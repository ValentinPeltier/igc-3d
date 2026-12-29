import { Color } from 'cesium';

/** Colors of the paraglider that the user can change, as #RRGGBB. */
export interface ParagliderColors {
  sailColor: string;
  harnessColor: string;
  helmetColor: string;
  clothesColor: string;
}

interface GltfMaterial {
  name: string;
  pbrMetallicRoughness: { baseColorFactor: number[] };
  emissiveFactor?: number[];
}

interface Gltf {
  materials: GltfMaterial[];
}

/** Share of its color that the sail emits: light shines through the fabric. */
const SAIL_GLOW = 0.25;

/** Loads the 3D model, and gives a function that returns the address of a copy in given colors. */
export async function loadParagliderModel(
  path: string,
): Promise<(colors: ParagliderColors) => string> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`3D model not available: ${response.status}`);
  }
  const model = (await response.json()) as Gltf;
  return (colors) => {
    const content = JSON.stringify(paintModel(model, colors));
    return URL.createObjectURL(new Blob([content], { type: 'model/gltf+json' }));
  };
}

/**
 * Returns a copy of the model in the given colors. The trousers share the material of the jacket, and
 * the stripes of the harness that of the sail: their vertices hold a darker shade.
 */
export function paintModel(model: Gltf, colors: ParagliderColors): Gltf {
  const colorOf: Record<string, string> = {
    sailMaterial: colors.sailColor,
    harnessMaterial: colors.harnessColor,
    helmetMaterial: colors.helmetColor,
    jacketMaterial: colors.clothesColor,
  };
  return {
    ...model,
    materials: model.materials.map((material) => {
      const hex = colorOf[material.name];
      return hex ? paintMaterial(material, hex) : material;
    }),
  };
}

function paintMaterial(material: GltfMaterial, hex: string): GltfMaterial {
  const { red, green, blue } = Color.fromCssColorString(hex);
  const linear = [red, green, blue].map((value) => toLinear(value));
  return {
    ...material,
    pbrMetallicRoughness: {
      ...material.pbrMetallicRoughness,
      baseColorFactor: [...linear, 1],
    },
    ...(material.emissiveFactor && {
      emissiveFactor: linear.map((value) => value * SAIL_GLOW),
    }),
  };
}

/** Converts a screen color value to the linear one that glTF expects. */
function toLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
