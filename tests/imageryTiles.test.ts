import { describe, expect, it } from 'vitest';
import { findQuarter, isInFrance } from '../src/map/imageryTiles';

describe('imageryTiles', () => {
  it('asks the IGN for France only', () => {
    expect(isInFrance({ west: 5.8, south: 45.2, east: 5.9, north: 45.3 }, 12)).toBe(true);
    expect(isInFrance({ west: 11.3, south: 47.2, east: 11.4, north: 47.3 }, 12)).toBe(false);
    expect(isInFrance({ west: 5.8, south: 45.2, east: 5.9, north: 45.3 }, 20)).toBe(false);
  });

  it('finds the quarter of the larger image', () => {
    expect(findQuarter(5, 8, 4)).toEqual({ x: 2, y: 4, level: 3, left: 256, top: 0 });
  });
});
