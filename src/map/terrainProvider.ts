import {
  BoundingSphere,
  Credit,
  Event,
  OrientedBoundingBox,
  QuantizedMeshTerrainData,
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
import { createTerrainGrid, type TerrainMeshData } from './terrainMesh';
import type { TerrainRequest, TerrainResponse } from './terrainMessages';

type Answer = (mesh: TerrainResponse['mesh']) => void;

const GRID = createTerrainGrid(TERRAIN_CELLS);
/** Skirts hide the gaps between tiles of different levels. Same height as for the grids of CesiumJS. */
const SKIRT_ERROR_FACTOR = 4;
const MAX_SKIRT_M = 1000;

/** Terrain of Mapterhorn, which CesiumJS cannot read by itself. A worker decodes the images. */
export class MapterhornTerrainProvider implements TerrainProvider {
  readonly credit = new Credit(TERRAIN_CREDIT, true);
  readonly tilingScheme = new WebMercatorTilingScheme();
  readonly errorEvent = new Event();
  readonly hasWaterMask = false;
  readonly hasVertexNormals = true;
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
      this.pending.get(data.id)?.(data.mesh);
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
    return this.requestMesh(x, y, level).then((mesh) => {
      if (!mesh) {
        this.reportError('Terrain tile not loaded', x, y, level);
        throw new Error('Terrain tile not loaded');
      }
      return this.createTerrainData(mesh, x, y, level);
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

  private createTerrainData(
    { vertices, normals, minHeight, maxHeight }: TerrainMeshData,
    x: number,
    y: number,
    level: number,
  ): TerrainData {
    const { ellipsoid } = this.tilingScheme;
    const rectangle = this.tilingScheme.tileXYToRectangle(x, y, level);
    const box = OrientedBoundingBox.fromRectangle(rectangle, minHeight, maxHeight, ellipsoid);
    const boundingSphere = BoundingSphere.fromOrientedBoundingBox(box);
    const skirtHeight = Math.min(
      this.getLevelMaximumGeometricError(level) * SKIRT_ERROR_FACTOR,
      MAX_SKIRT_M,
    );
    return new QuantizedMeshTerrainData({
      ...GRID,
      quantizedVertices: vertices,
      encodedNormals: normals,
      minimumHeight: minHeight,
      maximumHeight: maxHeight,
      boundingSphere,
      orientedBoundingBox: box,
      // CesiumJS computes this point again. In these units, it is always above the horizon.
      horizonOcclusionPoint: boundingSphere.center,
      westSkirtHeight: skirtHeight,
      southSkirtHeight: skirtHeight,
      eastSkirtHeight: skirtHeight,
      northSkirtHeight: skirtHeight,
      childTileMask: level < TERRAIN_MAX_LEVEL ? 15 : 0,
    });
  }

  private requestMesh(x: number, y: number, level: number): Promise<TerrainResponse['mesh']> {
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
