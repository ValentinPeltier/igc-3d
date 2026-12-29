import {
  type Appearance,
  ComponentDatatype,
  type Geometry,
  GeometryAttribute,
  Material,
  PolylineColorAppearance,
} from 'cesium';

const COLOR_OUTPUT = 'v_color = color;';

const VERTEX_VARIABLES = `
in float elapsed;
out float v_elapsedByDepth;
out float v_inverseDepth;
`;
// Cesium draws the line flat on the screen, so the depth must be taken into account here. Otherwise
// the cut would be metres away from the paraglider when the camera is close.
const ELAPSED_OUTPUT = `
    float depth = max(-(czm_modelViewRelativeToEye * p).z, czm_currentFrustum.x);
    v_inverseDepth = 1.0 / depth;
    v_elapsedByDepth = elapsed / depth;`;

const FRAGMENT_SHADER = `
in vec4 v_color;
in float v_elapsedByDepth;
in float v_inverseDepth;

void main()
{
    czm_materialInput materialInput;
    materialInput.s = v_elapsedByDepth / v_inverseDepth;
    czm_getMaterial(materialInput);
    out_FragColor = czm_gammaCorrect(v_color);
}
`;

// A material is the only public way to change a value of the shader at each frame.
const MATERIAL_SOURCE = `
czm_material czm_getMaterial(czm_materialInput materialInput)
{
    if (materialInput.s > visibleSeconds) {
        discard;
    }
    return czm_getDefaultMaterial(materialInput);
}
`;

/** Creates a material that hides the track after `uniforms.visibleSeconds`. */
export function createTrackMaterial(visibleSeconds: number): Material {
  return new Material({
    fabric: { uniforms: { visibleSeconds }, source: MATERIAL_SOURCE },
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

/** Stores in the line the elapsed seconds of each of its points. */
export function addElapsedSeconds(geometry: Geometry, elapsedSeconds: readonly number[]): void {
  const attributes = geometry.attributes as unknown as Record<string, GeometryAttribute>;
  attributes.elapsed = new GeometryAttribute({
    componentDatatype: ComponentDatatype.FLOAT,
    componentsPerAttribute: 1,
    values: new Float32Array(expandToVertices(elapsedSeconds)),
  });
}

/** Repeats the value of each point for its vertices: two at both ends of the line, else four. */
export function expandToVertices(values: readonly number[]): number[] {
  return values.flatMap((value, index) => {
    const isEnd = index === 0 || index === values.length - 1;
    return Array<number>(isEnd ? 2 : 4).fill(value);
  });
}
