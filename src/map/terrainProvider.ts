import {
  Credit,
  Event,
  HeightmapTerrainData,
  type TerrainData,
  TerrainProvider,
  type TileAvailability,
  TileProviderError,
  WebMercatorTilingScheme,
} from 'cesium';
import {
  TERRAIN_CELLS,
  TERRAIN_CREDIT,
  TERRAIN_MAX_LEVEL,
  TERRAIN_MAX_PENDING_TILES,
} from '../config';
import type { TerrainRequest, TerrainResponse } from './terrainMessages';

type Answer = (heights: TerrainResponse['heights']) => void;

/** Terrain of Mapterhorn, which CesiumJS cannot read by itself. A worker decodes the images. */
export class MapterhornTerrainProvider implements TerrainProvider {
  readonly credit = new Credit(TERRAIN_CREDIT, true);
  readonly tilingScheme = new WebMercatorTilingScheme();
  readonly errorEvent = new Event();
  readonly hasWaterMask = false;
  readonly hasVertexNormals = false;
  readonly availability = undefined as unknown as TileAvailability;
  private readonly worker = new Worker(new URL('./terrainWorker.ts', import.meta.url), {
    type: 'module',
  });
  private readonly pending = new Map<number, Answer>();
  private readonly levelZeroError = TerrainProvider.getEstimatedLevelZeroGeometricErrorForAHeightmap(
    this.tilingScheme.ellipsoid,
    TERRAIN_CELLS + 1,
    this.tilingScheme.getNumberOfXTilesAtLevel(0),
  );
  private lastId = 0;

  constructor() {
    this.worker.addEventListener('message', ({ data }: MessageEvent<TerrainResponse>) => {
      this.pending.get(data.id)?.(data.heights);
      this.pending.delete(data.id);
    });
    this.worker.addEventListener('error', (event) => {
      this.reportError(event.message, 0, 0, 0);
      for (const answer of this.pending.values()) {
        answer(null);
      }
      this.pending.clear();
    });
  }

  /** Returns undefined when too many tiles are being loaded: CesiumJS then asks again later. */
  requestTileGeometry(x: number, y: number, level: number): Promise<TerrainData> | undefined {
    if (this.pending.size >= TERRAIN_MAX_PENDING_TILES) {
      return undefined;
    }
    return this.requestHeights(x, y, level).then((heights) => {
      if (!heights) {
        this.reportError('Terrain tile not loaded', x, y, level);
        throw new Error('Terrain tile not loaded');
      }
      return new HeightmapTerrainData({
        buffer: heights,
        width: TERRAIN_CELLS + 1,
        height: TERRAIN_CELLS + 1,
        childTileMask: level < TERRAIN_MAX_LEVEL ? 15 : 0,
      });
    });
  }

  getLevelMaximumGeometricError(level: number): number {
    return this.levelZeroError / 2 ** level;
  }

  getTileDataAvailable(_x: number, _y: number, level: number): boolean {
    return level <= TERRAIN_MAX_LEVEL;
  }

  loadTileDataAvailability(): undefined {
    return undefined;
  }

  private requestHeights(x: number, y: number, level: number): Promise<TerrainResponse['heights']> {
    this.lastId += 1;
    const request: TerrainRequest = { id: this.lastId, x, y, level };
    return new Promise((resolve) => {
      this.pending.set(request.id, resolve);
      this.worker.postMessage(request);
    });
  }

  private reportError(message: string, x: number, y: number, level: number): void {
    this.errorEvent.raiseEvent(
      new TileProviderError(this as unknown as TerrainProvider, message, x, y, level),
    );
  }
}
