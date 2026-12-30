import { Cartesian3, JulianDate, type Viewer } from 'cesium';
import { SHARPNESS } from '../config';
import { Sharpness } from './sharpness';

/**
 * Draws the map with fewer pixels while it moves, on a device too slow for all of them, and sharp once it
 * stops. `mustBeSharp` is true for a video, and `findVideoScale` then tells the pixels that it needs.
 */
export function adaptSharpness(
  viewer: Viewer,
  mustBeSharp: () => boolean,
  findVideoScale: () => number,
): void {
  const { scene, camera, clock } = viewer;
  const full = viewer.resolutionScale;
  const sharpness = new Sharpness(full);
  const hasMoved = watchMoves(viewer);
  let tickMs = -Infinity;
  let movedMs = -Infinity;

  clock.onTick.addEventListener(() => {
    const nowMs = performance.now();
    const wasMoving = movedMs === tickMs;
    const frameMs = nowMs - tickMs;
    tickMs = nowMs;
    if (hasMoved(camera.positionWC, camera.directionWC, clock.currentTime)) {
      movedMs = nowMs;
      // At full sharpness for a video, the frames say nothing about the reduced one.
      if (wasMoving && !mustBeSharp()) {
        sharpness.addFrame(frameMs);
      }
    }
    const isAtRest = nowMs - movedMs > SHARPNESS.restMs;
    // A video in a small frame on the screen still needs all its pixels.
    const sharp = Math.max(full, findVideoScale());
    const scale = isAtRest || mustBeSharp() ? sharp : sharpness.scale;
    if (viewer.resolutionScale !== scale) {
      viewer.resolutionScale = scale;
      scene.requestRender();
    }
  });
}

/** Returns a function that tells whether the view or the time has changed since its last call. */
function watchMoves({ camera, clock }: Viewer) {
  const position = Cartesian3.clone(camera.positionWC);
  const direction = Cartesian3.clone(camera.directionWC);
  const time = JulianDate.clone(clock.currentTime);
  return (newPosition: Cartesian3, newDirection: Cartesian3, newTime: JulianDate): boolean => {
    const isSame =
      Cartesian3.equalsEpsilon(position, newPosition, 0, 0.001) &&
      Cartesian3.equalsEpsilon(direction, newDirection, 0, 0.00001) &&
      JulianDate.equals(time, newTime);
    Cartesian3.clone(newPosition, position);
    Cartesian3.clone(newDirection, direction);
    JulianDate.clone(newTime, time);
    return !isSame;
  };
}
