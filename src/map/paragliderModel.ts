import { Color } from 'cesium';
import {
  findHiddenMaterials,
  findMaterialColors,
  findMaterialRoughness,
  findHeadShift,
  findModelPaths,
  type Outfit,
  type Shift,
} from '../gear/outfit';
import type { ModelUris } from './paraglider';

interface GltfMaterial {
  name: string;
  pbrMetallicRoughness: { baseColorFactor: number[]; roughnessFactor?: number };
  emissiveFactor?: number[];
}

interface GltfPrimitive {
  attributes: Record<string, number>;
  indices?: number;
  material: number;
}

/** What the files of the gear hold: no texture, skin nor animation. */
export interface Gltf {
  asset: object;
  extensionsUsed?: string[];
  extensionsRequired?: string[];
  scene?: number;
  scenes: { nodes: number[] }[];
  nodes: { name: string; mesh?: number; children?: number[]; translation?: number[] }[];
  meshes: { primitives: GltfPrimitive[] }[];
  materials: GltfMaterial[];
  accessors: { bufferView: number }[];
  bufferViews: { buffer: number }[];
  buffers: object[];
}

/** Share of its color that the sail emits: light shines through the fabric. */
const SAIL_GLOW = 0.25;

/** Returns a copy of the file of a part with all of it moved. Its first node, the shared root, stays. */
export function moveModel(part: Gltf, { forward, up }: Shift): Gltf {
  const [root, ...others] = part.nodes;
  // The axes of the files: forward, up, right.
  return { ...part, nodes: [root!, ...others.map((node) => ({ ...node, translation: [forward, up, 0] }))] };
}

/** Puts in one model files that share their root node, which has to be the first one. */
export function mergeModels(parts: readonly Gltf[]): Gltf {
  return parts.slice(1).reduce(addModel, parts[0]!);
}

function addModel(model: Gltf, part: Gltf): Gltf {
  const [root, ...others] = part.nodes;
  // The root of the part is left out: its index 1 becomes the first one after the nodes of the model.
  const moveNode = (index: number) => index + model.nodes.length - 1;
  const [mergedRoot, ...nodes] = model.nodes;
  return {
    ...model,
    extensionsUsed: unite(model.extensionsUsed, part.extensionsUsed),
    extensionsRequired: unite(model.extensionsRequired, part.extensionsRequired),
    nodes: [
      { ...mergedRoot!, children: [...mergedRoot!.children!, ...root!.children!.map(moveNode)] },
      ...nodes,
      ...others.map((node) => ({
        ...node,
        ...(node.mesh !== undefined && { mesh: node.mesh + model.meshes.length }),
        ...(node.children && { children: node.children.map(moveNode) }),
      })),
    ],
    meshes: [...model.meshes, ...part.meshes.map((mesh) => moveMesh(mesh, model))],
    materials: [...model.materials, ...part.materials],
    accessors: [
      ...model.accessors,
      ...part.accessors.map((accessor) => ({
        ...accessor,
        bufferView: accessor.bufferView + model.bufferViews.length,
      })),
    ],
    bufferViews: [
      ...model.bufferViews,
      ...part.bufferViews.map((view) => ({ ...view, buffer: view.buffer + model.buffers.length })),
    ],
    buffers: [...model.buffers, ...part.buffers],
  };
}

/** A mesh of a part, with its indices moved after those of the model. */
function moveMesh(mesh: Gltf['meshes'][number], model: Gltf): Gltf['meshes'][number] {
  const moveAccessor = (index: number) => index + model.accessors.length;
  return {
    ...mesh,
    primitives: mesh.primitives.map((primitive) => ({
      ...primitive,
      attributes: Object.fromEntries(
        Object.entries(primitive.attributes).map(([name, index]) => [name, moveAccessor(index)]),
      ),
      ...(primitive.indices !== undefined && { indices: moveAccessor(primitive.indices) }),
      material: primitive.material + model.materials.length,
    })),
  };
}

function unite(first: string[] = [], second: string[] = []): string[] | undefined {
  const all = [...new Set([...first, ...second])];
  // glTF forbids an empty list.
  return all.length > 0 ? all : undefined;
}

/** Gives a function that loads the files of an outfit, and returns the addresses of the 3D model. */
export function createModelLoader(): (outfit: Outfit) => Promise<ModelUris> {
  const files = new Map<string, Promise<Gltf>>();
  const load = (path: string) => {
    let file = files.get(path);
    if (!file) {
      file = fetchModel(path);
      files.set(path, file);
      // To try again when the network is back.
      file.catch(() => files.delete(path));
    }
    return file;
  };
  return async (outfit) => {
    const [near, far] = await Promise.all(
      [false, true].map(async (isFar) => {
        const [wing, harness, helmet] = await Promise.all(findModelPaths(outfit, isFar).map(load));
        const parts = [wing!, harness!, moveModel(helmet!, findHeadShift(outfit))];
        const worn = hideMaterials(mergeModels(parts), findHiddenMaterials(outfit));
        const painted = paintModel(worn, findMaterialColors(outfit));
        const model = finishModel(painted, findMaterialRoughness(outfit));
        const content = new Blob([JSON.stringify(model)], { type: 'model/gltf+json' });
        return URL.createObjectURL(content);
      }),
    );
    return { near: near!, far: far! };
  };
}

async function fetchModel(path: string): Promise<Gltf> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`3D model not available: ${response.status}`);
  }
  return (await response.json()) as Gltf;
}

/** Returns a copy of the model without what is made of the materials named. */
export function hideMaterials(model: Gltf, names: readonly string[]): Gltf {
  const isShown = ({ material }: GltfPrimitive) => !names.includes(model.materials[material]!.name);
  return {
    ...model,
    meshes: model.meshes.map((mesh) => ({ ...mesh, primitives: mesh.primitives.filter(isShown) })),
  };
}

/** Returns a copy of the model with the given color for each material named. */
export function paintModel(model: Gltf, colors: Record<string, string>): Gltf {
  return {
    ...model,
    materials: model.materials.map((material) => {
      const hex = colors[material.name];
      return hex ? paintMaterial(material, hex) : material;
    }),
  };
}

/** Returns a copy of the model with the given roughness for each material named. */
export function finishModel(model: Gltf, roughness: Record<string, number>): Gltf {
  return {
    ...model,
    materials: model.materials.map((material) => {
      const roughnessFactor = roughness[material.name];
      return roughnessFactor === undefined
        ? material
        : { ...material, pbrMetallicRoughness: { ...material.pbrMetallicRoughness, roughnessFactor } };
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
