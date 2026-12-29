import { describe, expect, it } from 'vitest';
import { findBlankCells, findQuarter, isInFrance } from '../src/map/imageryTiles';

describe('imageryTiles', () => {
  it('asks the IGN for France only', () => {
    expect(isInFrance({ west: 5.8, south: 45.2, east: 5.9, north: 45.3 }, 12)).toBe(true);
    expect(isInFrance({ west: 11.3, south: 47.2, east: 11.4, north: 47.3 }, 12)).toBe(false);
    expect(isInFrance({ west: 5.8, south: 45.2, east: 5.9, north: 45.3 }, 20)).toBe(false);
  });

  it('finds the quarter of the larger image', () => {
    expect(findQuarter(5, 8, 4)).toEqual({ x: 2, y: 4, level: 3, left: 256, top: 0 });
  });

  it('finds the blank part of a photo, with a margin', () => {
    const pixels = new Uint8ClampedArray(4 * 4 * 4).fill(80);
    pixels.fill(255, 0, 4);
    expect(findBlankCells(pixels, 4)).toEqual([0, 1, 4, 5]);
    expect(findBlankCells(new Uint8ClampedArray(4 * 4 * 4).fill(80), 4)).toEqual([]);
  });
});
