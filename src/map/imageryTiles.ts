import { FRENCH_AREAS, IGN_MAX_LEVEL } from '../config';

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
