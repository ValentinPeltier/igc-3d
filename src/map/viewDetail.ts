import type { Viewer } from 'cesium';
import { VIEW_DETAILS } from '../config';

export type ViewDetail = keyof typeof VIEW_DETAILS;

/** Sets the detail of the map, and how fast it decreases with the distance. */
export function setViewDetail(viewer: Viewer, detail: ViewDetail): void {
  const { error, haze, distantError } = VIEW_DETAILS[detail];
  const { globe, fog } = viewer.scene;
  globe.maximumScreenSpaceError = error;
  fog.density = haze;
  fog.screenSpaceErrorFactor = distantError;
}
