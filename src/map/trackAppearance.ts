import {
  type Appearance,
  Cartesian3,
  ComponentDatatype,
  type Geometry,
  GeometryAttribute,
  Material,
  PolylineColorAppearance,
} from 'cesium';
import { TRACK_TIP_S } from '../config';

const COLOR_OUTPUT = 'v_color = color;';

const VERTEX_VARIABLES = `
in vec3 elapsed;
out float v_elapsed;
out vec3 v_positionEC;
`;
// Cesium gives each vertex the w of its projection, so the graphics card already takes the depth into
// account between two points: the values are passed as they are.
const ELAPSED_OUTPUT = `
    vec3 positionEC = (czm_modelViewRelativeToEye * p).xyz;
    vec3 otherEC = (czm_modelViewRelativeToEye * (usePrev ? prev : next)).xyz;
    float ownElapsed = elapsed.y;
    float near = czm_currentFrustum.x;
    // Cesium cuts the segments that go behind the camera: the same point is needed here.
    if (positionEC.z > -near && otherEC.z < -near) {
        float share = (positionEC.z + near) / (positionEC.z - otherEC.z);
        positionEC = mix(positionEC, otherEC, share);
        ownElapsed = mix(ownElapsed, usePrev ? elapsed.x : elapsed.z, share);
    }
    v_elapsed = ownElapsed;
    v_positionEC = positionEC;`;

const FRAGMENT_SHADER = `
in vec4 v_color;
in float v_elapsed;
in vec3 v_positionEC;

void main()
{
    czm_materialInput materialInput;
    materialInput.s = v_elapsed;
    materialInput.positionToEyeEC = -v_positionEC;
    czm_getMaterial(materialInput);
    out_FragColor = czm_gammaCorrect(v_color);
}
`;

// A material is the only public way to change a value of the shader at each frame.
const MATERIAL_SOURCE = `
czm_material czm_getMaterial(czm_materialInput materialInput)
{
    vec3 pilotEC = czm_viewRotation *
        ((pilotHigh - czm_encodedCameraPositionMCHigh) + (pilotLow - czm_encodedCameraPositionMCLow));
    vec3 fromPilotEC = -materialInput.positionToEyeEC - pilotEC;
    // The older turns stay whole, even close to the pilot.
    bool isCurrent = abs(materialInput.s - currentSeconds) < tipSeconds;
    bool isClose = length(fromPilotEC) < clearance;
    // The time is not exact between two points on every graphics card: the end could go past the pilot.
    bool isPast = dot(fromPilotEC, czm_viewRotation * flightDirection) > 0.0;
    if (materialInput.s > visibleSeconds || (isCurrent && (isClose || isPast))) {
        discard;
    }
    return czm_getDefaultMaterial(materialInput);
}
`;

/**
 * Creates a material that hides the track after `uniforms.visibleSeconds`. Around `uniforms.currentSeconds`, it
 * also hides what is closer to the pilot than `uniforms.clearance`, in metres, and what is ahead of them along
 * `uniforms.flightDirection`, nothing when it is zero.
 */
export function createTrackMaterial(visibleSeconds: number): Material {
  return new Material({
    fabric: {
      uniforms: {
        visibleSeconds,
        currentSeconds: 0,
        tipSeconds: TRACK_TIP_S,
        // In two parts: the numbers of the graphics card are too short for a position on the Earth.
        pilotHigh: new Cartesian3(),
        pilotLow: new Cartesian3(),
        clearance: 0,
        flightDirection: new Cartesian3(),
      },
      source: MATERIAL_SOURCE,
    },
  });
}

/** Creates the colored line of Cesium, cut where the material says. */
export function createTrackAppearance(material: Material): Appearance {
  const standard = new PolylineColorAppearance().vertexShaderSource;
  const appearance = new PolylineColorAppearance({
    vertexShaderSource: standard
      .replace('void main()', `${VERTEX_VARIABLES}\nvoid main()`)
      .replace(COLOR_OUTPUT, `${COLOR_OUTPUT}${ELAPSED_OUTPUT}`),
    fragmentShaderSource: FRAGMENT_SHADER,
  });
  appearance.material = material;
  return appearance;
}

/**
 * Stores in the line the elapsed seconds of each of its points, with those of its two neighbors: the
 * shader needs them when it cuts a segment.
 */
export function addElapsedSeconds(geometry: Geometry, elapsedSeconds: readonly number[]): void {
  const attributes = geometry.attributes as unknown as Record<string, GeometryAttribute>;
  attributes.elapsed = new GeometryAttribute({
    componentDatatype: ComponentDatatype.FLOAT,
    componentsPerAttribute: 3,
    values: new Float32Array(expandToVertices(withNeighbors(elapsedSeconds)).flat()),
  });
}

/** Gives each value with the previous and the next one. The ends are their own neighbors. */
export function withNeighbors(values: readonly number[]): [number, number, number][] {
  return values.map((value, index) => [
    values[index - 1] ?? value,
    value,
    values[index + 1] ?? value,
  ]);
}

/** Repeats the value of each point for its vertices: two at both ends of the line, else four. */
export function expandToVertices<T>(values: readonly T[]): T[] {
  return values.flatMap((value, index) => {
    const isEnd = index === 0 || index === values.length - 1;
    return Array<T>(isEnd ? 2 : 4).fill(value);
  });
}
