import {
  Cartographic,
  sampleTerrainMostDetailed,
  type TerrainProvider,
  type Viewer,
} from 'cesium';
import { GROUND_CHECK_S, TERRAIN_TIMEOUT_S } from '../config';
import type { Message } from '../i18n';
import { computeAltitudeOffsets } from '../igc/altitudeOffsets';
import type { Flight } from '../igc/types';

/** Offset to add to the altitude of each point, with a warning when it could not be computed. */
export interface AltitudeCalibration {
  offsetsM: number[];
  warning?: Message;
}

/**
 * Aligns the start and the end of the flight with the ground.
 *
 * The file and the terrain may use different altitude references, about 50 m apart in France.
 */
export async function calibrateAltitude(
  viewer: Viewer,
  flight: Flight,
): Promise<AltitudeCalibration> {
  try {
    const offsetsM = computeAltitudeOffsets(flight.points, await findGroundHeights(viewer, flight));
    if (offsetsM) {
      return { offsetsM };
    }
  } catch (error) {
    console.warn(error);
  }
  return {
    offsetsM: flight.points.map(() => 0),
    warning: { key: 'warnings.autoOffsetFailed' },
  };
}

/** Only the first and last minutes are measured: the rest is far from the ground and costs data. */
async function findGroundHeights(viewer: Viewer, flight: Flight): Promise<(number | undefined)[]> {
  const terrain = await waitForTerrain(viewer);
  const marginMs = GROUND_CHECK_S * 1000;
  const positions = flight.points.map((point) =>
    point.timeMs <= flight.startMs + marginMs || point.timeMs >= flight.endMs - marginMs
      ? Cartographic.fromDegrees(point.longitude, point.latitude)
      : undefined,
  );
  await sampleTerrainMostDetailed(
    terrain,
    positions.filter((position) => position !== undefined),
  );
  return positions.map((position) => position?.height);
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
