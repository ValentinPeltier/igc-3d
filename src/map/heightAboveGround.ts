import { Cartographic, JulianDate, type Viewer } from 'cesium';
import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';

/** Height of the current point above the terrain on screen, or null when it is not loaded. */
export function measureHeightAboveGround(
  viewer: Viewer,
  flight: Flight,
  offsetM: number,
): number | null {
  const timeMs = JulianDate.toDate(viewer.clock.currentTime).getTime();
  const point = flight.points[findPointIndex(flight.points, timeMs)]!;
  const ground = viewer.scene.globe.getHeight(
    Cartographic.fromDegrees(point.longitude, point.latitude),
  );
  return ground === undefined ? null : point.altitude + offsetM - ground;
}
