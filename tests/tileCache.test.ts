import { describe, expect, it } from 'vitest';
import { TILE_CACHE } from '../src/config';
import { findTileCacheSize } from '../src/map/tileCache';

describe('findTileCacheSize', () => {
  it('stays small on a phone', () => {
    expect(findTileCacheSize(390, 800)).toBe(TILE_CACHE.min);
  });

  it('grows with the screen, up to a limit', () => {
    expect(findTileCacheSize(1920, 1080)).toBeGreaterThan(1285);
    expect(findTileCacheSize(7680, 4320)).toBe(TILE_CACHE.max);
  });
});
