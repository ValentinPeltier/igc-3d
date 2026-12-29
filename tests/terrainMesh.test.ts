import { describe, expect, it } from 'vitest';
import { createTerrainGrid, createTerrainMesh } from '../src/map/terrainMesh';
import { findSourceArea, SOURCE_SIZE } from '../src/map/terrarium';

const tile = { x: 2 ** 12, y: 2 ** 12, level: 13 };
const createImage = (height: (column: number) => number) =>
  Float32Array.from({ length: SOURCE_SIZE ** 2 }, (_, i) => height(i % SOURCE_SIZE));

/** Reads back a direction written on two bytes. */
function decodeNormal(normals: Uint8Array, index: number): number[] {
  let [x, y] = [0, 1].map((i) => (normals[index * 2 + i]! / 255) * 2 - 1) as [number, number];
  const z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) {
    [x, y] = [(1 - Math.abs(y)) * Math.sign(x), (1 - Math.abs(x)) * Math.sign(y)];
  }
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

describe('createTerrainMesh', () => {
  it('gives the heights from the lowest to the highest', () => {
    const area = findSourceArea(tile.x, tile.y, 13, 10, 4);
    const image = createImage((column) => 100 + column);
    const mesh = createTerrainMesh(image, area, tile, 4);
    expect(mesh.minHeight).toBeLessThan(mesh.maxHeight);
    expect(mesh.vertices[2 * 25]).toBe(0);
    expect(mesh.vertices[2 * 25 + 4]).toBe(32767);
  });

  it('turns the normals away from the slope, also along the edges of the image', () => {
    // At longitude 0 and near the equator, the east is the y axis of the Earth, and up is x.
    const area = findSourceArea(tile.x, tile.y, 13, 10, 4);
    const flat = createTerrainMesh(createImage(() => 0), area, tile, 4);
    expect(decodeNormal(flat.normals, 0)[0]).toBeGreaterThan(0.99);
    const slope = createTerrainMesh(createImage((column) => column * 40), area, tile, 4);
    const [edge, inside] = [0, 12].map((index) => decodeNormal(slope.normals, index));
    expect(edge![1]).toBeLessThan(-0.3);
    expect(edge![1]).toBeCloseTo(inside![1]!, 1);
  });
});

describe('createTerrainGrid', () => {
  it('lists the edges from south to north and from west to east', () => {
    const grid = createTerrainGrid(2);
    expect(grid.indices).toHaveLength(24);
    expect(grid.westIndices).toEqual([6, 3, 0]);
    expect(grid.eastIndices).toEqual([8, 5, 2]);
    expect(grid.northIndices).toEqual([0, 1, 2]);
    expect(grid.southIndices).toEqual([6, 7, 8]);
  });
});
