import type { TerrainMeshData } from './terrainMesh';

/** Asks the terrain worker for the heights of a tile. */
export interface TerrainRequest {
  id: number;
  x: number;
  y: number;
  level: number;
}

/** Shape of the tile, or null when it could not be loaded. */
export interface TerrainResponse {
  id: number;
  mesh: TerrainMeshData | null;
}
