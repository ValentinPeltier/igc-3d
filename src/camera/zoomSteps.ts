import { ZOOM_FAR_M } from '../config';

/**
 * Returns the metres that a zoom moves the camera by, over 0 to move away. They are a share of the distance to
 * what is the closest, so the zoom is slower and slower on the way in. From far away, this share shrinks.
 *
 * `strength` is what the user asks for: -0.2 gets closer by about a fifth.
 */
export function measureZoomStep(distanceM: number, strength: number): number {
  return distanceM * (Math.exp(strength / (1 + distanceM / ZOOM_FAR_M)) - 1);
}

/**
 * Changes the angle of a view, in radians. The same `strength` always makes the picture as much larger or
 * smaller, whatever the angle.
 */
export function zoomAngle(angle: number, strength: number): number {
  return 2 * Math.atan(Math.tan(angle / 2) * Math.exp(strength));
}
