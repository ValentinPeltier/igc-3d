import { Cartographic, sampleTerrain, type Viewer } from 'cesium';
import { MAX_AUTO_OFFSET_M, TERRAIN_MAX_LEVEL } from '../config';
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
    const grounds = await sampleTerrain(
      viewer.terrainProvider,
      TERRAIN_MAX_LEVEL,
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
