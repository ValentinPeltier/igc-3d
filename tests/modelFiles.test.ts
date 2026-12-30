import { describe, expect, it } from 'vitest';
import farText from '../public/models/paraglider-far.gltf?raw';
import nearText from '../public/models/paraglider.gltf?raw';
import { EYES } from '../scripts/paraglider/pilot.mjs';
import { PILOT_EYES } from '../src/config';

interface Primitive {
  material: number;
  indices?: number;
  attributes: Record<string, number>;
}
interface Model {
  nodes: { name: string; mesh?: number; translation?: number[] }[];
  meshes: { primitives: Primitive[] }[];
  materials: { name: string }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }[];
  bufferViews: { byteOffset?: number; byteStride?: number }[];
  buffers: { uri: string }[];
  images?: unknown[];
}

const near = JSON.parse(nearText) as Model;
const far = JSON.parse(farText) as Model;
const primitives = ({ meshes }: Model) => meshes.flatMap((mesh) => mesh.primitives);
const countTriangles = (model: Model) =>
  primitives(model).reduce(
    (sum, { indices }) => sum + (indices === undefined ? 0 : model.accessors[indices]!.count / 3),
    0,
  );

const COMPONENTS = {
  5121: { size: 1, read: (view: DataView, at: number) => view.getUint8(at) / 255 },
  5123: { size: 2, read: (view: DataView, at: number) => view.getUint16(at, true) / 65535 },
  5126: { size: 4, read: (view: DataView, at: number) => view.getFloat32(at, true) },
} as const;

/** Colors of the vertices of a part, as red, green and blue from 0 to 1. */
function readColors(model: Model, { attributes }: Primitive): number[][] {
  const accessor = model.accessors[attributes.COLOR_0!]!;
  const { byteOffset = 0, byteStride } = model.bufferViews[accessor.bufferView]!;
  const bytes = Uint8Array.from(atob(model.buffers[0]!.uri.split(',')[1]!), (char) => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const { size, read } = COMPONENTS[accessor.componentType as keyof typeof COMPONENTS];
  const stride = byteStride ?? size * (accessor.type === 'VEC4' ? 4 : 3);
  const start = byteOffset + (accessor.byteOffset ?? 0);
  return Array.from({ length: accessor.count }, (_, index) =>
    [0, 1, 2].map((channel) => read(view, start + index * stride + channel * size)),
  );
}

describe('the files of the 3D model', () => {
  it('put the eyes of the pilot view where the pilot is drawn', () => {
    const [x, y] = near.nodes.find(({ name }) => name === 'paraglider')!.translation!;
    expect(PILOT_EYES.forward).toBeCloseTo(EYES[0] + x!, 3);
    expect(PILOT_EYES.up).toBeCloseTo(EYES[1] + y!, 3);
  });

  it('have the head and the helmet apart, for the pilot view to hide them', () => {
    expect(near.nodes.filter(({ mesh }) => mesh !== undefined).map(({ name }) => name)).toEqual(
      expect.arrayContaining(['head', 'helmet']),
    );
  });

  it.each([
    ['near', near],
    ['far', far],
  ])('have no pattern on what the user colors: %s', (_name, model) => {
    expect(model.images).toBeUndefined();
    const names = model.materials.map(({ name }) => name);
    expect(names.filter((name) => /sail|wing/i.test(name))).toEqual(['sailMaterial']);
    for (const name of ['sailMaterial', 'harnessMaterial', 'jacketMaterial', 'helmetMaterial']) {
      const parts = primitives(model).filter(({ material }) => names[material] === name);
      expect(parts).toHaveLength(1);
      // The vertices only darken the color of the user: a tint of their own would draw a pattern.
      const tint = Math.max(...readColors(model, parts[0]!).map((rgb) => Math.max(...rgb) - Math.min(...rgb)));
      expect(tint).toBeLessThan(0.01);
    }
  });

  it('are much lighter for the paraglider seen from far away', () => {
    expect(countTriangles(far)).toBeLessThan(countTriangles(near) / 3);
  });
});
