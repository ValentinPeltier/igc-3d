import { ZOOM_FAR_M } from '../config';

/** Largest strength applied in one go: the share of the distance is measured again after each part. */
const MAX_PART = 0.1;

/**
 * Returns the metres that a zoom moves the camera by, over 0 to move away. They are a share of the distance to
 * what is the closest, so the zoom is slower and slower on the way in. From far away, this share shrinks.
 *
 * `strength` is what the user asks for: -0.2 gets closer by about a fifth. A slow device receives many notches
 * of the wheel at once: in one go, they would send the camera thousands of kilometres away.
 */
export function measureZoomStep(distanceM: number, strength: number): number {
  const parts = Math.max(Math.ceil(Math.abs(strength) / MAX_PART), 1);
  let distance = distanceM;
  for (let part = 0; part < parts; part += 1) {
    distance *= Math.exp(strength / parts / (1 + distance / ZOOM_FAR_M));
  }
  return distance - distanceM;
}

/**
 * Changes the angle of a view, in radians. The same `strength` always makes the picture as much larger or
 * smaller, whatever the angle.
 */
export function zoomAngle(angle: number, strength: number): number {
  return 2 * Math.atan(Math.tan(angle / 2) * Math.exp(strength));
}
