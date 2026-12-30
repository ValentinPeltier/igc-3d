import type { Viewer } from 'cesium';
import { TILE_CACHE } from '../config';

/** Returns how many hidden tiles to keep in memory for a map of this size, in CSS pixels. */
export function findTileCacheSize(width: number, height: number): number {
  const size = Math.round((width * height * TILE_CACHE.perMegapixel) / 1e6);
  return Math.min(Math.max(size, TILE_CACHE.min), TILE_CACHE.max);
}

/**
 * Adapts the memory of the tiles to the size of the map. When it is too small for the view, CesiumJS
 * drops tiles that it needs again at once: the detail then changes endlessly, even when nothing moves.
 */
export function fitTileCache(viewer: Viewer): void {
  const { canvas, globe } = viewer.scene;
  new ResizeObserver(() => {
    globe.tileCacheSize = findTileCacheSize(canvas.clientWidth, canvas.clientHeight);
  }).observe(canvas);
}
