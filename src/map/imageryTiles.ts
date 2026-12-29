import { FRENCH_AREAS, IGN_MAX_LEVEL, IGN_MIN_LEVEL } from '../config';

/** Bounds in degrees. */
export interface Area {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** Tells whether the IGN may have a photo of a tile. Its bounds are wider than the territory. */
export function isInFrance(tile: Area, level: number): boolean {
  return (
    level >= IGN_MIN_LEVEL &&
    level <= IGN_MAX_LEVEL &&
    FRENCH_AREAS.some(
      (area) =>
        tile.west < area.east &&
        tile.east > area.west &&
        tile.south < area.north &&
        tile.north > area.south,
    )
  );
}

/** Finds the quarter of a 512 pixel image that covers a tile of 256 pixels. */
export function findQuarter(x: number, y: number, level: number) {
  return { x: x >> 1, y: y >> 1, level: level - 1, left: (x % 2) * 256, top: (y % 2) * 256 };
}

/**
 * Finds the cells of a small copy of an image that are blank, or next to a blank one. The photos of
 * the IGN are white outside France. Returns an empty list when only a few cells are white, like snow.
 */
export function findBlankCells(pixels: Uint8ClampedArray, side: number): number[] {
  const isBlank = (column: number, row: number) => {
    const at = (row * side + column) * 4;
    return pixels[at]! >= 254 && pixels[at + 1]! >= 254 && pixels[at + 2]! >= 254;
  };
  const cells = Array.from({ length: side * side }, (_, cell) => cell);
  const blankCount = cells.filter((cell) => isBlank(cell % side, Math.floor(cell / side))).length;
  if (blankCount < cells.length * MIN_BLANK_SHARE) {
    return [];
  }
  return cells.filter((cell) => {
    const [column, row] = [cell % side, Math.floor(cell / side)];
    return NEIGHBOURS.some(([right, down]) => {
      const [x, y] = [column + right, row + down];
      return x >= 0 && x < side && y >= 0 && y < side && isBlank(x, y);
    });
  });
}

const MIN_BLANK_SHARE = 0.02;
const NEIGHBOURS = [-1, 0, 1].flatMap((down) => [-1, 0, 1].map((right) => [right, down] as const));
