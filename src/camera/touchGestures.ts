import {
  Cartesian2,
  Cartesian3,
  Math as CesiumMath,
  Matrix3,
  Quaternion,
  type Viewer,
} from 'cesium';
import {
  DOUBLE_TAP_ZOOM_PX,
  TOUCH_PINCH_POWER,
  TOUCH_TILT_DEG_PER_PX,
} from '../config';
import { findCenter, findGround, placeCamera } from './cameraMoves';
import {
  type Finger,
  type FingerPair,
  isTwisted,
  measurePair,
  type PairGesture,
  recognizePair,
  turnBetween,
} from './fingers';

/** `follow` and `pilot` handle the zooms, and `free` handles all the touches. */
export type TouchMode = 'off' | 'follow' | 'pilot' | 'free';

/** Zooms of each view. `strength` is under 0 to get closer. */
export interface Zooms {
  follow: (strength: number) => void;
  /** Zooms on a point of the ground. */
  free: (strength: number, anchor: Cartesian3) => void;
  pilot: (strength: number) => void;
}

const DOUBLE_TAP_MAX_DELAY_MS = 300;
const DOUBLE_TAP_MAX_DISTANCE_PX = 40;
const TAP_MAX_MOVE_PX = 10;
/** Pitch limits of the camera: nearly straight down, and nearly at the horizon. */
const MIN_PITCH = CesiumMath.toRadians(-89);
const MAX_PITCH = CesiumMath.toRadians(-3);

interface Pair {
  start: readonly [Finger, Finger];
  last: FingerPair;
  gesture: PairGesture | null;
  isTurning: boolean;
  startAngle: number;
  /** Point of the ground that stays under the fingers. */
  anchor: Cartesian3;
}

/**
 * Touch gestures of a map: one finger moves, two fingers zoom, turn and tilt, and a double tap
 * followed by a slide zooms with one finger. Returns the function that changes the mode.
 */
export function createTouchGestures(
  viewer: Viewer,
  zooms: Zooms,
): (mode: TouchMode) => void {
  const { canvas } = viewer;
  const fingers = new Map<number, Finger>();
  let mode: TouchMode = 'off';
  let lastTap: (Finger & { timeMs: number }) | null = null;
  let pressed: (Finger & { timeMs: number }) | null = null;
  let isZooming = false;
  let panAnchor: Cartesian3 | null = null;
  let pair: Pair | null = null;

  const readFinger = (event: PointerEvent): Finger => {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };

  const startPair = () => {
    const [a, b] = [...fingers.values()];
    if (!a || !b) {
      return;
    }
    const last = measurePair(a, b);
    pair = {
      start: [a, b],
      last,
      gesture: null,
      isTurning: false,
      startAngle: last.angle,
      anchor: findGround(viewer, last.middle),
    };
  };

  const onDown = (event: PointerEvent) => {
    if (mode === 'off' || event.pointerType !== 'touch') {
      return;
    }
    const finger = { ...readFinger(event), timeMs: event.timeStamp };
    const isDoubleTap =
      fingers.size === 0 &&
      lastTap !== null &&
      finger.timeMs - lastTap.timeMs < DOUBLE_TAP_MAX_DELAY_MS &&
      distanceBetween(finger, lastTap) < DOUBLE_TAP_MAX_DISTANCE_PX;
    lastTap = null;
    pressed = fingers.size === 0 ? finger : null;
    fingers.set(event.pointerId, finger);
    isZooming = isDoubleTap || (isZooming && fingers.size > 1);
    if (mode === 'free' || isZooming) {
      event.stopPropagation();
    }
    if (!isZooming) {
      panAnchor = mode === 'free' && fingers.size === 1 ? findGround(viewer, finger) : null;
      pair = null;
      if (fingers.size === 2) {
        startPair();
      }
    }
  };

  const onMove = (event: PointerEvent) => {
    const before = fingers.get(event.pointerId);
    if (!before) {
      return;
    }
    const finger = readFinger(event);
    fingers.set(event.pointerId, finger);
    if (mode !== 'free' && !isZooming && !pair) {
      return;
    }
    // In the follow view, CesiumJS still turns the camera with the fingers.
    if (mode === 'free' || isZooming) {
      event.stopPropagation();
    }
    if (isZooming) {
      zoomWithOneFinger(finger.y - before.y);
    } else if (pair) {
      movePair(pair);
    } else if (panAnchor) {
      holdGround(viewer, panAnchor, finger);
    }
  };

  const onEnd = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) {
      return;
    }
    if (mode === 'free' || isZooming) {
      event.stopPropagation();
    }
    const finger = { ...readFinger(event), timeMs: event.timeStamp };
    const isTap =
      event.type === 'pointerup' &&
      !isZooming &&
      pressed !== null &&
      finger.timeMs - pressed.timeMs < DOUBLE_TAP_MAX_DELAY_MS &&
      distanceBetween(finger, pressed) < TAP_MAX_MOVE_PX;
    lastTap = isTap ? finger : null;
    pressed = null;
    pair = null;
    isZooming &&= fingers.size > 0;
    // The finger that stays on the screen goes on moving the map.
    const [remaining] = fingers.values();
    panAnchor = mode === 'free' && remaining && fingers.size === 1 ? findGround(viewer, remaining) : null;
  };

  const zoomWithOneFinger = (movedY: number) => {
    const strength = -movedY / DOUBLE_TAP_ZOOM_PX;
    if (mode === 'free') {
      zooms.free(strength, findGround(viewer, findCenter(canvas)));
    } else if (mode !== 'off') {
      zooms[mode](strength);
    }
  };

  const movePair = (current: Pair) => {
    const [a, b] = [...fingers.values()];
    if (!a || !b || fingers.size !== 2) {
      return;
    }
    const now = measurePair(a, b);
    const strength = Math.log(current.last.gap / now.gap) * TOUCH_PINCH_POWER;
    current.gesture ??= recognizePair(current.start, [a, b]);
    if (mode === 'pilot' || mode === 'follow') {
      zooms[mode](strength);
    } else if (current.gesture === 'tilt') {
      tilt(viewer, findGround(viewer, findCenter(canvas)), current.last.middle.y - now.middle.y);
    } else if (current.gesture === 'transform') {
      zooms.free(strength, current.anchor);
      if (current.isTurning) {
        turnAround(viewer, current.anchor, turnBetween(current.last.angle, now.angle));
      }
      current.isTurning ||= isTwisted(turnBetween(current.startAngle, now.angle));
      holdGround(viewer, current.anchor, now.middle);
    }
    current.last = now;
  };

  // On the parent of the map, to hold the touches back before Cesium sees them.
  const parent = canvas.parentElement ?? canvas;
  const options = { capture: true };
  parent.addEventListener('pointerdown', onDown, options);
  parent.addEventListener('pointermove', onMove, options);
  parent.addEventListener('pointerup', onEnd, options);
  parent.addEventListener('pointercancel', onEnd, options);
  return (newMode) => {
    mode = newMode;
    isZooming = false;
    panAnchor = null;
    pair = null;
  };
}

const distanceBetween = (a: Finger, b: Finger) => Math.hypot(a.x - b.x, a.y - b.y);

/** Moves the camera, at the same height, to bring a point of the ground under a finger. */
function holdGround(viewer: Viewer, anchor: Cartesian3, finger: Finger): void {
  const { camera } = viewer;
  const ray = camera.getPickRay(new Cartesian2(finger.x, finger.y));
  if (!ray) {
    return;
  }
  const up = Cartesian3.normalize(anchor, new Cartesian3());
  const toAnchor = Cartesian3.subtract(anchor, ray.origin, new Cartesian3());
  const height = Cartesian3.dot(toAnchor, up);
  const slope = Cartesian3.dot(ray.direction, up);
  const distance = Cartesian3.magnitude(toAnchor);
  // Close to the horizon, one pixel would move the camera by kilometres.
  const reach = height * slope > 0 ? Math.min(height / slope, 2 * distance) : distance;
  const under = Cartesian3.multiplyByScalar(ray.direction, reach, new Cartesian3());
  const move = Cartesian3.subtract(toAnchor, under, new Cartesian3());
  const climb = Cartesian3.multiplyByScalar(up, Cartesian3.dot(move, up), new Cartesian3());
  Cartesian3.subtract(move, climb, move);
  placeCamera(viewer, Cartesian3.add(camera.positionWC, move, move));
}

/** Turns the camera around the vertical of a point, so that the map follows the fingers. */
function turnAround(viewer: Viewer, anchor: Cartesian3, angle: number): void {
  rotateCamera(viewer, anchor, Cartesian3.normalize(anchor, new Cartesian3()), angle);
}

/** Tilts the camera around a point: sliding up raises the view to the horizon. */
function tilt(viewer: Viewer, anchor: Cartesian3, movedUp: number): void {
  const { camera } = viewer;
  const wanted = camera.pitch + CesiumMath.toRadians(movedUp * TOUCH_TILT_DEG_PER_PX);
  const angle = CesiumMath.clamp(wanted, MIN_PITCH, MAX_PITCH) - camera.pitch;
  rotateCamera(viewer, anchor, camera.rightWC, angle);
}

function rotateCamera(viewer: Viewer, anchor: Cartesian3, axis: Cartesian3, angle: number): void {
  const { camera } = viewer;
  const rotation = Matrix3.fromQuaternion(Quaternion.fromAxisAngle(axis, angle));
  const rotate = (vector: Cartesian3) =>
    Matrix3.multiplyByVector(rotation, vector, new Cartesian3());
  const offset = rotate(Cartesian3.subtract(camera.positionWC, anchor, new Cartesian3()));
  camera.setView({
    destination: Cartesian3.add(anchor, offset, offset),
    orientation: { direction: rotate(camera.directionWC), up: rotate(camera.upWC) },
  });
  placeCamera(viewer, camera.positionWC.clone());
}
