import decodeWebp from '@jsquash/webp/decode';
import {
  TERRAIN_CELLS,
  TERRAIN_IMAGE_CACHE_SIZE,
  TERRAIN_MAX_SOURCE_LEVEL,
  TERRAIN_SOURCE_SHIFT,
  TERRAIN_URL,
} from '../config';
import type { TerrainRequest, TerrainResponse } from './terrainMessages';
import { decodeHeights, findSourceArea, sampleHeights } from './terrarium';

const NOT_FOUND = 404;

/** Images being loaded or already decoded, from the least to the most recently used. */
const images = new Map<string, Promise<Float32Array | null>>();

self.addEventListener('message', async ({ data }: MessageEvent<TerrainRequest>) => {
  const heights = await loadTile(data).catch(() => null);
  const response: TerrainResponse = { id: data.id, heights };
  self.postMessage(response, { transfer: heights ? [heights.buffer] : [] });
});

/** Loads a tile from the most detailed image that exists there. */
async function loadTile({ x, y, level }: TerrainRequest): Promise<Float32Array<ArrayBuffer>> {
  let sourceLevel = Math.max(Math.min(level - TERRAIN_SOURCE_SHIFT, TERRAIN_MAX_SOURCE_LEVEL), 0);
  for (; sourceLevel >= 0; sourceLevel -= 1) {
    const area = findSourceArea(x, y, level, sourceLevel, TERRAIN_CELLS);
    const image = await loadImage(area.level, area.x, area.y);
    if (image) {
      return sampleHeights(image, area, TERRAIN_CELLS) as Float32Array<ArrayBuffer>;
    }
  }
  throw new Error('No terrain');
}

function loadImage(level: number, x: number, y: number): Promise<Float32Array | null> {
  const key = `${level}/${x}/${y}`;
  const known = images.get(key);
  const image = known ?? fetchImage(level, x, y);
  images.delete(key);
  images.set(key, image);
  if (!known) {
    // A failed request must be tried again the next time.
    image.catch(() => images.delete(key));
    const oldest = images.keys().next().value;
    if (images.size > TERRAIN_IMAGE_CACHE_SIZE && oldest) {
      images.delete(oldest);
    }
  }
  return image;
}

/** Returns null where the terrain has no image this detailed. */
async function fetchImage(level: number, x: number, y: number): Promise<Float32Array | null> {
  const url = TERRAIN_URL.replace('{z}', String(level))
    .replace('{x}', String(x))
    .replace('{y}', String(y));
  const response = await fetch(url);
  if (response.status === NOT_FOUND) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Terrain: ${response.status}`);
  }
  // Not the decoder of the browser: some of them change the colors slightly against tracking, and
  // one unit of red is 256 metres.
  const { data } = await decodeWebp(await response.arrayBuffer());
  return decodeHeights(data);
}
