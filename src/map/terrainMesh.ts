import { sampleHeights, SOURCE_SIZE, type SourceArea } from './terrarium';

/** Largest value of the coordinates of a vertex: from one edge of the tile to the other. */
const MAX_COORDINATE = 32767;
const EARTH_RADIUS_M = 6_371_000;

/** Vertices of a terrain tile, in the format of `QuantizedMeshTerrainData`. */
export interface TerrainMeshData {
  /** All the longitudes, then all the latitudes, then all the heights. */
  vertices: Uint16Array<ArrayBuffer>;
  /** Two bytes for each vertex: the direction that the ground faces, for the sunlight. */
  normals: Uint8Array<ArrayBuffer>;
  minHeight: number;
  maxHeight: number;
}

/** Creates the vertices of a tile, row by row from the north-west, with `cells` + 1 on each side. */
export function createTerrainMesh(
  image: Float32Array,
  area: SourceArea,
  tile: { x: number; y: number; level: number },
  cells: number,
): TerrainMeshData {
  const side = cells + 1;
  const count = side * side;
  // One more row and column all around, to know the slope at the edges.
  const heights = sampleWithMargin(image, area, cells);
  const at = (row: number, column: number) => heights[(row + 1) * (side + 2) + column + 1]!;
  let [minHeight, maxHeight] = [Infinity, -Infinity];
  for (let index = 0; index < count; index += 1) {
    const height = at(Math.floor(index / side), index % side);
    minHeight = Math.min(minHeight, height);
    maxHeight = Math.max(maxHeight, height);
  }

  const vertices = new Uint16Array(count * 3);
  const normals = new Uint8Array(count * 2);
  const heightScale = MAX_COORDINATE / Math.max(maxHeight - minHeight, 0.001);
  const tileAngle = (2 * Math.PI) / 2 ** tile.level;
  const north = findLatitude(tile.y, tile.level);
  const south = findLatitude(tile.y + 1, tile.level);
  for (let row = 0; row < side; row += 1) {
    const latitude = findLatitude(tile.y + row / cells, tile.level);
    const v = Math.round(((latitude - south) / (north - south)) * MAX_COORDINATE);
    // The Mercator projection keeps the angles: a cell has the same size in both directions.
    const cellM = (tileAngle / cells) * EARTH_RADIUS_M * Math.cos(latitude);
    for (let column = 0; column < side; column += 1) {
      const index = row * side + column;
      vertices[index] = Math.round((column / cells) * MAX_COORDINATE);
      vertices[count + index] = v;
      vertices[2 * count + index] = Math.round((at(row, column) - minHeight) * heightScale);
      const toEast = (at(row, column + 1) - at(row, column - 1)) / (2 * cellM);
      const toNorth = (at(row - 1, column) - at(row + 1, column)) / (2 * cellM);
      const longitude = (tile.x + column / cells) * tileAngle - Math.PI;
      encodeNormal(toEarthAxes(-toEast, -toNorth, longitude, latitude), normals, index * 2);
    }
  }
  return { vertices, normals, minHeight, maxHeight };
}

/** Triangles shared by all the tiles, and the vertices along each edge. */
export function createTerrainGrid(cells: number) {
  const side = cells + 1;
  const indices = new Uint16Array(cells * cells * 6);
  let next = 0;
  for (let row = 0; row < cells; row += 1) {
    for (let column = 0; column < cells; column += 1) {
      const northWest = row * side + column;
      const southWest = northWest + side;
      indices.set(
        [northWest, southWest, northWest + 1, northWest + 1, southWest, southWest + 1],
        next,
      );
      next += 6;
    }
  }
  const createEdge = (find: (position: number) => number) =>
    Array.from({ length: side }, (_, position) => find(position));
  return {
    indices,
    // From south to north, and from west to east: CesiumJS would sort them otherwise.
    westIndices: createEdge((position) => (cells - position) * side),
    eastIndices: createEdge((position) => (cells - position) * side + cells),
    northIndices: createEdge((position) => position),
    southIndices: createEdge((position) => cells * side + position),
  };
}

function sampleWithMargin(image: Float32Array, area: SourceArea, cells: number): Float32Array {
  const { left, top, step } = area;
  const wide = cells + 3;
  const heights = sampleHeights(
    image,
    { ...area, left: left - step, top: top - step },
    wide - 1,
  );
  // Outside the image, the slope of its last cell goes on. The edge would look flat otherwise.
  const extend = (from: number, along: number, inwards: number) => {
    for (let i = 0; i < wide; i += 1) {
      const edge = from + i * along;
      heights[edge] = 2 * heights[edge + inwards]! - heights[edge + 2 * inwards]!;
    }
  };
  const last = wide - 1;
  const size = step * cells;
  if (left === 0) {
    extend(0, wide, 1);
  }
  if (left + size === SOURCE_SIZE) {
    extend(last, wide, -1);
  }
  if (top === 0) {
    extend(0, 1, wide);
  }
  if (top + size === SOURCE_SIZE) {
    extend(last * wide, 1, -wide);
  }
  return heights;
}

/** Latitude of the top of a row of tiles, in radians. */
function findLatitude(y: number, level: number): number {
  return Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** level)));
}

type Vector = readonly [number, number, number];

/** Turns the direction (east, north, 1) to the axes of the Earth. */
function toEarthAxes(east: number, north: number, longitude: number, latitude: number): Vector {
  const [sinLon, cosLon] = [Math.sin(longitude), Math.cos(longitude)];
  const [sinLat, cosLat] = [Math.sin(latitude), Math.cos(latitude)];
  const outwards = cosLat - north * sinLat;
  return [
    outwards * cosLon - east * sinLon,
    outwards * sinLon + east * cosLon,
    sinLat + north * cosLat,
  ];
}

/** Writes a direction on two bytes, as the points of an octahedron unfolded on a square. */
function encodeNormal([x, y, z]: Vector, target: Uint8Array, at: number): void {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z);
  let [u, v] = [x / sum, y / sum];
  if (z < 0) {
    [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
  }
  target[at] = Math.round((u * 0.5 + 0.5) * 255);
  target[at + 1] = Math.round((v * 0.5 + 0.5) * 255);
}
