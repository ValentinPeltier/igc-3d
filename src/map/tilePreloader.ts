import {
  Cartesian2,
  Cartesian3,
  Ellipsoid,
  Matrix3,
  Matrix4,
  Quaternion,
  type Viewer,
} from 'cesium';
import {
  PRELOAD_DIRECTIONS,
  PRELOAD_ERROR_FACTOR,
  PRELOAD_INTERVAL_MS,
  PRELOAD_MOVE_RATIO,
  PRELOAD_PLAYING_INTERVAL_MS,
  PRELOAD_QUIET_MS,
} from '../config';

const TRACKING_SETTLE_MS = 1000;

/**
 * Loads in advance the tiles that appear when the camera turns around its target.
 *
 * Cesium only loads what the camera sees. Once the current view is complete, the scene is also
 * rendered from the other directions, just before the normal rendering of the frame: only the last
 * one reaches the screen. These views use less detail, to download less. `isEnabled` is false in the
 * pilot view, where the camera turns on itself.
 */
export function preloadTilesAround(viewer: Viewer, isEnabled: () => boolean): void {
  const { scene, camera, clock } = viewer;

  let direction = 0;
  let completeDirections = 0;
  let lastPassMs = 0;
  let trackingChangedMs = 0;
  let isPreloading = false;
  let preloadedFrom: Cartesian3 | null = null;
  viewer.trackedEntityChanged.addEventListener(() => {
    trackingChangedMs = performance.now();
  });

  // On the window, before the gestures of the map hold the touches back.
  let isPressed = false;
  const options = { capture: true, passive: true };
  window.addEventListener('pointerdown', () => (isPressed = true), options);
  window.addEventListener('pointerup', () => (isPressed = false), options);
  window.addEventListener('pointercancel', () => (isPressed = false), options);
  let usedMs = -Infinity;
  for (const type of ['pointermove', 'pointerdown', 'wheel', 'keydown']) {
    window.addEventListener(type, () => (usedMs = performance.now()), options);
  }

  const hasMoved = (target: Cartesian3): boolean => {
    if (!preloadedFrom) {
      return true;
    }
    const range = Cartesian3.distance(camera.positionWC, target);
    return Cartesian3.distance(camera.positionWC, preloadedFrom) > range * PRELOAD_MOVE_RATIO;
  };

  clock.onTick.addEventListener(() => {
    const nowMs = performance.now();
    if (
      isPreloading ||
      !isEnabled() ||
      // A pass in the middle of a gesture would make it jerky.
      isPressed ||
      nowMs - usedMs < PRELOAD_QUIET_MS ||
      nowMs - lastPassMs < (clock.shouldAnimate ? PRELOAD_PLAYING_INTERVAL_MS : PRELOAD_INTERVAL_MS) ||
      // Cesium places the camera itself just after a change of tracked entity.
      nowMs - trackingChangedMs < TRACKING_SETTLE_MS ||
      !scene.globe.tilesLoaded
    ) {
      return;
    }
    const target = findTarget(viewer);
    if (!target) {
      return;
    }
    if (hasMoved(target)) {
      preloadedFrom = Cartesian3.clone(camera.positionWC);
      completeDirections = 0;
    } else if (completeDirections >= PRELOAD_DIRECTIONS) {
      return;
    }

    lastPassMs = nowMs;
    isPreloading = true;
    direction = (direction % PRELOAD_DIRECTIONS) + 1;
    try {
      const angle = (direction * 2 * Math.PI) / (PRELOAD_DIRECTIONS + 1);
      const isComplete = renderFrom(viewer, target, angle);
      completeDirections = isComplete ? completeDirections + 1 : 0;
    } finally {
      isPreloading = false;
    }
  });
}

/** Point that the camera turns around: the paraglider, or the ground at the center of the view. */
function findTarget(viewer: Viewer): Cartesian3 | undefined {
  const { scene, camera, trackedEntity, clock } = viewer;
  if (trackedEntity) {
    return trackedEntity.position?.getValue(clock.currentTime);
  }
  const { clientWidth, clientHeight } = scene.canvas;
  const ray = camera.getPickRay(new Cartesian2(clientWidth / 2, clientHeight / 2));
  return ray && scene.globe.pick(ray, scene);
}

/** Renders the scene once, turned around the target, and tells whether all its tiles are loaded. */
function renderFrom(viewer: Viewer, target: Cartesian3, angle: number): boolean {
  const { scene, camera, clock } = viewer;
  const { globe } = scene;
  const saved = {
    transform: Matrix4.clone(camera.transform),
    position: Cartesian3.clone(camera.position),
    direction: Cartesian3.clone(camera.direction),
    up: Cartesian3.clone(camera.up),
    right: Cartesian3.clone(camera.right),
    error: globe.maximumScreenSpaceError,
    showsPrimitives: scene.primitives.show,
  };

  const vertical = Ellipsoid.WGS84.geodeticSurfaceNormal(target);
  const rotation = Matrix3.fromQuaternion(Quaternion.fromAxisAngle(vertical, angle));
  const rotate = (vector: Cartesian3) =>
    Matrix3.multiplyByVector(rotation, vector, new Cartesian3());
  const offset = Cartesian3.subtract(camera.positionWC, target, new Cartesian3());

  try {
    // Without an offset, this only changes the reference frame of the camera.
    camera.lookAtTransform(Matrix4.IDENTITY);
    const [direction, up, right] = [camera.direction, camera.up, camera.right].map(rotate);
    Cartesian3.add(target, rotate(offset), camera.position);
    camera.direction = direction!;
    camera.up = up!;
    camera.right = right!;
    globe.maximumScreenSpaceError = saved.error * PRELOAD_ERROR_FACTOR;
    // Nobody sees this rendering: the track, the names and the paraglider need no tiles.
    scene.primitives.show = false;
    scene.render(clock.currentTime);
    return globe.tilesLoaded;
  } finally {
    globe.maximumScreenSpaceError = saved.error;
    scene.primitives.show = saved.showsPrimitives;
    camera.lookAtTransform(saved.transform);
    camera.position = saved.position;
    camera.direction = saved.direction;
    camera.up = saved.up;
    camera.right = saved.right;
  }
}
