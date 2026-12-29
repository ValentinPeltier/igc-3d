/** Asks the terrain worker for the heights of a tile. */
export interface TerrainRequest {
  id: number;
  x: number;
  y: number;
  level: number;
}

/** Heights of the tile, or null when they could not be loaded. */
export interface TerrainResponse {
  id: number;
  heights: Float32Array<ArrayBuffer> | null;
}
