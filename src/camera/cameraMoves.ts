import { Cartesian2, Cartesian3, Matrix4, type Viewer } from 'cesium';
import { ZOOM_MAX_DISTANCE_M, ZOOM_MIN_DISTANCE_M } from '../config';
import { measureZoomStep } from './zoomSteps';

/** Used where the sky is, and where there is no ground to hold. */
const SKY_DISTANCE_M = 3000;

/** Place on the map, in pixels from its top left corner. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Returns the middle of the map. */
export const findCenter = (canvas: HTMLCanvasElement): ScreenPoint => ({
  x: canvas.clientWidth / 2,
  y: canvas.clientHeight / 2,
});

/** Finds the ground that shows at a place of the map. */
export function pickGround({ camera, scene }: Viewer, { x, y }: ScreenPoint): Cartesian3 | undefined {
  const ray = camera.getPickRay(new Cartesian2(x, y));
  return ray && scene.globe.pick(ray, scene);
}

/** Finds the ground that shows at a place of the map, or a point far away in the sky. */
export function findGround(viewer: Viewer, point: ScreenPoint): Cartesian3 {
  const { camera } = viewer;
  const ray = camera.getPickRay(new Cartesian2(point.x, point.y));
  const ground = pickGround(viewer, point);
  if (ground || !ray) {
    return ground ?? camera.positionWC.clone();
  }
  const away = Cartesian3.multiplyByScalar(ray.direction, SKY_DISTANCE_M, new Cartesian3());
  return Cartesian3.add(ray.origin, away, away);
}

/** Zooms on the paraglider, which the camera follows: its position is relative to it. */
export function zoomFollowing({ camera }: Viewer, strength: number): void {
  // Until Cesium follows, the position is from the centre of the Earth: scaling it would change the height.
  if (Matrix4.equals(camera.transform, Matrix4.IDENTITY)) {
    return;
  }
  const distance = Cartesian3.magnitude(camera.position);
  const wanted = limitZoom(distance, measureZoomStep(distance, strength), ZOOM_MIN_DISTANCE_M);
  camera.position = Cartesian3.multiplyByScalar(camera.position, wanted / distance, new Cartesian3());
}

/** Zooms on a point of the ground, slowly when it or the paraglider is close. */
export function zoomTo(
  viewer: Viewer,
  anchor: Cartesian3,
  strength: number,
  paragliderDistanceM: number,
): void {
  const offset = Cartesian3.subtract(viewer.camera.positionWC, anchor, new Cartesian3());
  const distance = Cartesian3.magnitude(offset);
  const step = measureZoomStep(Math.min(distance, paragliderDistanceM), strength);
  const wanted = limitZoom(distance, step, Math.min(distance, ZOOM_MIN_DISTANCE_M));
  Cartesian3.multiplyByScalar(offset, wanted / distance, offset);
  placeCamera(viewer, Cartesian3.add(anchor, offset, offset));
}

/** Distance after a zoom. A camera already too far stays there, and can come back. */
function limitZoom(distance: number, step: number, min: number): number {
  return Math.min(Math.max(distance + step, min), Math.max(distance, ZOOM_MAX_DISTANCE_M));
}

/** Moves the camera without turning it, and keeps the horizon level. */
export function placeCamera(viewer: Viewer, destination: Cartesian3): void {
  const { heading, pitch } = viewer.camera;
  viewer.camera.setView({ destination, orientation: { heading, pitch, roll: 0 } });
}
