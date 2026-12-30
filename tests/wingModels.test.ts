import { describe, expect, it } from 'vitest';
import { WING_MODELS } from '../src/gear/wings';

interface Model {
  nodes: { name: string }[];
  meshes: { primitives: { indices: number; material: number; mode?: number }[] }[];
  materials: { name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }[];
  accessors: { count: number }[];
}

const files = import.meta.glob<string>('../public/models/wings/*.gltf', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const read = (name: string) => JSON.parse(files[`../public/models/wings/${name}.gltf`]!) as Model;
/** Mode 4, the default of glTF: the others draw the lines. */
const countTriangles = (model: Model) =>
  model.meshes
    .flatMap((mesh) => mesh.primitives)
    .filter(({ mode = 4 }) => mode === 4)
    .reduce((sum, { indices }) => sum + model.accessors[indices]!.count / 3, 0);
const recolorable = ({ materials }: Model) =>
  materials
    .map(({ name }) => name.replace('Material', ''))
    .filter((name) => name.startsWith('wing') && name !== 'wingIntake');
const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

describe.each(WING_MODELS.map((wing) => [wing.id, wing] as const))('the wing %s', (id, wing) => {
  const near = read(id);
  const far = read(`${id}-far`);

  it('has a color for each of its parts, in each colorway', () => {
    for (const { colors } of wing.colorways) {
      expect(Object.keys(colors).sort()).toEqual(recolorable(near).sort());
      expect(Object.keys(colors).sort()).toEqual(recolorable(far).sort());
    }
  });

  it('is drawn in its first colorway', () => {
    for (const [part, hex] of Object.entries(wing.colorways[0]!.colors)) {
      const { pbrMetallicRoughness } = near.materials.find(({ name }) => name === `${part}Material`)!;
      [1, 3, 5].forEach((start, index) => {
        const expected = toLinear(Number.parseInt(hex.slice(start, start + 2), 16) / 255);
        expect(pbrMetallicRoughness.baseColorFactor[index]).toBeCloseTo(expected, 3);
      });
    }
  });

  it('has its risers, seen from close only', () => {
    expect(near.nodes.map(({ name }) => name)).toContain('risers');
    expect(far.nodes.map(({ name }) => name)).not.toContain('risers');
  });

  it('stays light, more so far away', () => {
    expect(countTriangles(near)).toBeLessThan(20_000);
    expect(countTriangles(far)).toBeLessThan(2_000);
  });
});
