import {
  type Appearance,
  ComponentDatatype,
  type Geometry,
  GeometryAttribute,
  Material,
  PolylineColorAppearance,
} from 'cesium';

const COLOR_OUTPUT = 'v_color = color;';

const FRAGMENT_SHADER = `
in vec4 v_color;
in float v_elapsed;

void main()
{
    czm_materialInput materialInput;
    materialInput.s = v_elapsed;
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
      .replace('void main()', 'in float elapsed;\nout float v_elapsed;\n\nvoid main()')
      .replace(COLOR_OUTPUT, `${COLOR_OUTPUT}\n    v_elapsed = elapsed;`),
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
