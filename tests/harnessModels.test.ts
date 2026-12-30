import { describe, expect, it } from 'vitest';
import { HARNESSES } from '../src/gear/harnesses';

interface Model {
  nodes: { name: string }[];
  meshes: { primitives: { indices: number; material: number }[] }[];
  materials: { name: string; pbrMetallicRoughness: { baseColorFactor: number[] } }[];
  accessors: { count: number }[];
}

const files = import.meta.glob<string>('../public/models/harnesses/*.gltf', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const read = (name: string) => JSON.parse(files[`../public/models/harnesses/${name}.gltf`]!) as Model;
const primitives = ({ meshes }: Model) => meshes.flatMap((mesh) => mesh.primitives);
const countTriangles = (model: Model) =>
  primitives(model).reduce((sum, { indices }) => sum + model.accessors[indices]!.count / 3, 0);
const recolorable = ({ materials }: Model) =>
  materials.map(({ name }) => name.replace('Material', '')).filter((name) => name.startsWith('harness'));
const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

describe.each(HARNESSES.map((harness) => [harness.id, harness] as const))('the harness %s', (id, harness) => {
  const near = read(id);
  const far = read(`${id}-far`);

  it('has a color for each of its parts, in each colorway', () => {
    for (const { colors } of harness.colorways) {
      expect(Object.keys(colors).sort()).toEqual(recolorable(near).sort());
    }
  });

  it('is drawn in its first colorway', () => {
    for (const [part, hex] of Object.entries(harness.colorways[0]!.colors)) {
      const { pbrMetallicRoughness } = near.materials.find(({ name }) => name === `${part}Material`)!;
      const expected = [1, 3, 5].map((start) => toLinear(Number.parseInt(hex.slice(start, start + 2), 16) / 255));
      expected.forEach((value, index) =>
        expect(pbrMetallicRoughness.baseColorFactor[index]).toBeCloseTo(value, 3),
      );
    }
  });

  it('stays light, more so far away', () => {
    expect(countTriangles(near)).toBeLessThan(25_000);
    expect(countTriangles(far)).toBeLessThan(2_000);
  });

  it('has a material for each piece of clothing that shows', () => {
    const names = near.materials.map(({ name }) => name);
    const legs = ['trousersMaterial', 'bootsMaterial'];
    const isCocoon = !names.includes('trousersMaterial');
    expect(names).toEqual(expect.arrayContaining(['jacketMaterial', 'glovesMaterial', ...(isCocoon ? [] : legs)]));
  });

  it('leaves the helmet to its own file', () => {
    expect(near.nodes.map(({ name }) => name)).not.toContain('helmet');
  });
});
