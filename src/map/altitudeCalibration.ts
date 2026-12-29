import {
  Cartographic,
  sampleTerrainMostDetailed,
  type TerrainProvider,
  type Viewer,
} from 'cesium';
import { MAX_AUTO_OFFSET_M, TERRAIN_TIMEOUT_S } from '../config';
import type { Message } from '../i18n';
import type { Flight } from '../igc/types';

/** Offset to add to the altitudes of a flight, with a warning when it could not be computed. */
export interface AltitudeOffset {
  offsetM: number;
  warning?: Message;
}

/**
 * Aligns the start and the end of the flight with the ground.
 *
 * The file and the terrain may use different altitude references, about 50 m apart in France. Both
 * ends are measured because the first GPS altitudes are often wrong. The higher offset is kept, so
 * that neither end is underground.
 */
export async function computeAltitudeOffset(
  viewer: Viewer,
  flight: Flight,
): Promise<AltitudeOffset> {
  const ends = [flight.points[0]!, flight.points[flight.points.length - 1]!];
  try {
    const terrain = await waitForTerrain(viewer);
    const grounds = await sampleTerrainMostDetailed(
      terrain,
      ends.map((point) => Cartographic.fromDegrees(point.longitude, point.latitude)),
    );
    const offsets = ends
      .map((point, i) => Math.round(grounds[i]!.height - point.altitude))
      // Also rejects NaN, given by a missing terrain height.
      .filter((offset) => Math.abs(offset) <= MAX_AUTO_OFFSET_M);
    if (offsets.length > 0) {
      return { offsetM: Math.max(...offsets) };
    }
  } catch (error) {
    console.warn(error);
  }
  return { offsetM: 0, warning: { key: 'warnings.autoOffsetFailed' } };
}

/** Cesium has no terrain provider until the world terrain is loaded. */
function waitForTerrain(viewer: Viewer): Promise<TerrainProvider> {
  if (viewer.terrainProvider) {
    return Promise.resolve(viewer.terrainProvider);
  }
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      stopListening();
      reject(new Error('Terrain not available'));
    }, TERRAIN_TIMEOUT_S * 1000);
    const stopListening = viewer.scene.terrainProviderChanged.addEventListener(() => {
      if (viewer.terrainProvider) {
        clearTimeout(timeout);
        stopListening();
        resolve(viewer.terrainProvider);
      }
    });
  });
}
