import {
  TERRAIN_FULL_DETAIL_LEVEL,
  TERRAIN_MAX_SOURCE_LEVEL,
  TERRAIN_SOURCE_SHIFT,
} from '../config';

/** Pixels on each side of a terrain image. */
export const SOURCE_SIZE = 512;

/** Part of a terrain image that covers one tile of CesiumJS. */
export interface SourceArea {
  level: number;
  x: number;
  y: number;
  /** First pixel of the area, and pixels between two heights. */
  left: number;
  top: number;
  step: number;
}

/** Level of the most detailed image worth loading for a tile. */
export function findSourceLevel(level: number): number {
  const shift = TERRAIN_SOURCE_SHIFT + (level < TERRAIN_FULL_DETAIL_LEVEL ? 1 : 0);
  return Math.max(Math.min(level - shift, TERRAIN_MAX_SOURCE_LEVEL), 0);
}

/** Finds the part of the image of a lower level, or of the same one, that covers a tile. */
export function findSourceArea(
  x: number,
  y: number,
  level: number,
  sourceLevel: number,
  cells: number,
): SourceArea {
  const divisions = 2 ** (level - sourceLevel);
  const size = SOURCE_SIZE / divisions;
  return {
    level: sourceLevel,
    x: Math.floor(x / divisions),
    y: Math.floor(y / divisions),
    left: (x % divisions) * size,
    top: (y % divisions) * size,
    step: size / cells,
  };
}

/** Converts the pixels of a Terrarium image to heights in metres. */
export function decodeHeights(pixels: Uint8ClampedArray): Float32Array {
  const heights = new Float32Array(pixels.length / 4);
  for (let i = 0; i < heights.length; i += 1) {
    const at = i * 4;
    heights[i] = pixels[at]! * 256 + pixels[at + 1]! + pixels[at + 2]! / 256 - 32768;
  }
  return heights;
}

/** Reads the heights of an area on a grid of `cells` + 1 points per side, edges included. */
export function sampleHeights(heights: Float32Array, area: SourceArea, cells: number): Float32Array {
  const side = cells + 1;
  const grid = new Float32Array(side * side);
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      grid[row * side + column] = interpolate(
        heights,
        area.left + column * area.step - 0.5,
        area.top + row * area.step - 0.5,
      );
    }
  }
  return grid;
}

function interpolate(heights: Float32Array, x: number, y: number): number {
  const last = SOURCE_SIZE - 1;
  const [px, py] = [Math.min(Math.max(x, 0), last), Math.min(Math.max(y, 0), last)];
  const [left, top] = [Math.floor(px), Math.floor(py)];
  const [right, bottom] = [Math.min(left + 1, last), Math.min(top + 1, last)];
  const [toRight, toBottom] = [px - left, py - top];
  const at = (column: number, row: number) => heights[row * SOURCE_SIZE + column]!;
  const above = at(left, top) * (1 - toRight) + at(right, top) * toRight;
  const below = at(left, bottom) * (1 - toRight) + at(right, bottom) * toRight;
  return above * (1 - toBottom) + below * toBottom;
}
