import { describe, expect, it } from 'vitest';
import { HELMETS } from '../src/gear/helmets';

interface Primitive {
  attributes: { POSITION: number };
  indices: number;
  material: number;
}

interface Model {
  nodes: { name: string; mesh?: number; scale?: number[] }[];
  meshes: { primitives: Primitive[] }[];
  materials: { name: string }[];
  accessors: { bufferView: number; count: number }[];
  bufferViews: { byteOffset: number }[];
  buffers: { uri: string }[];
}

/** Middle of the head, in the axes of the files. */
const HEAD = [-0.29, 0.985, 0];

const files = import.meta.glob<string>('../public/models/helmets/*.gltf', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const read = (name: string) => JSON.parse(files[`../public/models/helmets/${name}.gltf`]!) as Model;
const countTriangles = ({ meshes, accessors }: Model) =>
  meshes.flatMap((mesh) => mesh.primitives).reduce((sum, { indices }) => sum + accessors[indices]!.count / 3, 0);

/** Share of the triangles of a material that face away from the middle of the head. */
function measureOutwardShare(model: Model, material: string): number {
  const bytes = Uint8Array.from(atob(model.buffers[0]!.uri.split(',')[1]!), (character) => character.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const startOf = (accessor: number) => model.bufferViews[model.accessors[accessor]!.bufferView]!.byteOffset;
  let [outward, total] = [0, 0];
  for (const { mesh, scale } of model.nodes) {
    for (const primitive of mesh === undefined ? [] : model.meshes[mesh]!.primitives) {
      if (model.materials[primitive.material]!.name !== material) {
        continue;
      }
      // Each position takes 8 bytes: three shares of the scale of the node, and one unused value.
      const readPosition = (vertex: number) =>
        [0, 1, 2].map(
          (axis) =>
            (view.getInt16(startOf(primitive.attributes.POSITION) + vertex * 8 + axis * 2, true) / 32767) *
            scale![axis]!,
        );
      for (let index = 0; index < model.accessors[primitive.indices]!.count; index += 3) {
        const [a, b, c] = [0, 1, 2].map((corner) =>
          readPosition(view.getUint16(startOf(primitive.indices) + (index + corner) * 2, true)),
        );
        const u = b!.map((value, axis) => value - a![axis]!);
        const v = c!.map((value, axis) => value - a![axis]!);
        const normal = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
        const fromHead = a!.map((value, axis) => (value + b![axis]! + c![axis]!) / 3 - HEAD[axis]!);
        outward += normal.reduce((sum, value, axis) => sum + value * fromHead[axis]!, 0) > 0 ? 1 : 0;
        total += 1;
      }
    }
  }
  return outward / total;
}

describe.each(HELMETS)('the %s helmet', (id) => {
  const near = read(id);
  const far = read(`${id}-far`);

  it('has a shell that the user can color, in a node that the pilot view hides', () => {
    for (const { nodes, materials } of [near, far]) {
      expect(nodes.map(({ name }) => name)).toContain('helmet');
      expect(materials.map(({ name }) => name)).toContain('helmetMaterial');
    }
  });

  // The site only draws the front of a solid surface: inside out, the shell would show its far side.
  it('has its shell turned outwards', () => {
    expect(measureOutwardShare(near, 'helmetMaterial')).toBeGreaterThan(0.95);
  });

  it('stays light, more so far away', () => {
    expect(countTriangles(near)).toBeLessThan(10_000);
    expect(countTriangles(far)).toBeLessThan(600);
  });
});
