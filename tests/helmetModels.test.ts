import { describe, expect, it } from 'vitest';
import { HELMETS } from '../src/gear/helmets';

interface Model {
  nodes: { name: string }[];
  meshes: { primitives: { indices: number }[] }[];
  materials: { name: string }[];
  accessors: { count: number }[];
}

const files = import.meta.glob<string>('../public/models/helmets/*.gltf', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const read = (name: string) => JSON.parse(files[`../public/models/helmets/${name}.gltf`]!) as Model;
const countTriangles = ({ meshes, accessors }: Model) =>
  meshes.flatMap((mesh) => mesh.primitives).reduce((sum, { indices }) => sum + accessors[indices]!.count / 3, 0);

describe.each(HELMETS)('the %s helmet', (id) => {
  const near = read(id);
  const far = read(`${id}-far`);

  it('has a shell that the user can color, in a node that the pilot view hides', () => {
    for (const { nodes, materials } of [near, far]) {
      expect(nodes.map(({ name }) => name)).toContain('helmet');
      expect(materials.map(({ name }) => name)).toContain('helmetMaterial');
    }
  });

  it('stays light, more so far away', () => {
    expect(countTriangles(near)).toBeLessThan(10_000);
    expect(countTriangles(far)).toBeLessThan(600);
  });
});
