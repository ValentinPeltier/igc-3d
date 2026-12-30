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
  TOUCH_MIN_DISTANCE_M,
  TOUCH_PINCH_POWER,
  TOUCH_TILT_DEG_PER_PX,
} from '../config';
import {
  type Finger,
  type FingerPair,
  isTwisted,
  measurePair,
  type PairGesture,
  recognizePair,
  turnBetween,
} from './fingers';

/**
 * `follow` only adds the zoom with one finger, `pilot` handles the zooms, and `free` handles all the
 * touches.
 */
export type TouchMode = 'off' | 'follow' | 'pilot' | 'free';

/** Runs the zooms that depend on the view. */
export interface TouchZooms {
  runFree: (zoom: () => void) => void;
  /** `factor` is under 1 to get closer. */
  zoomPilot: (factor: number) => void;
}

const DOUBLE_TAP_MAX_DELAY_MS = 300;
const DOUBLE_TAP_MAX_DISTANCE_PX = 40;
const TAP_MAX_MOVE_PX = 10;
/** Pitch limits of the camera: nearly straight down, and nearly at the horizon. */
const MIN_PITCH = CesiumMath.toRadians(-89);
const MAX_PITCH = CesiumMath.toRadians(-3);
/** Used when a finger is on the sky, where there is no ground to hold. */
const SKY_DISTANCE_M = 3000;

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
  { runFree, zoomPilot }: TouchZooms,
): (mode: TouchMode) => void {
  const { canvas, camera, scene } = viewer;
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

  const findGround = ({ x, y }: Finger): Cartesian3 => {
    const ray = camera.getPickRay(new Cartesian2(x, y));
    const ground = ray && scene.globe.pick(ray, scene);
    if (ground || !ray) {
      return ground ?? camera.positionWC.clone();
    }
    const away = Cartesian3.multiplyByScalar(ray.direction, SKY_DISTANCE_M, new Cartesian3());
    return Cartesian3.add(ray.origin, away, away);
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
      anchor: findGround(last.middle),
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
    if (mode !== 'follow' && !isZooming) {
      panAnchor = mode === 'free' && fingers.size === 1 ? findGround(finger) : null;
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
    event.stopPropagation();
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
    panAnchor = mode === 'free' && remaining && fingers.size === 1 ? findGround(remaining) : null;
  };

  const zoomWithOneFinger = (movedY: number) => {
    const factor = Math.exp(-movedY / DOUBLE_TAP_ZOOM_PX);
    if (mode === 'follow') {
      // The position of the camera is relative to the paraglider.
      const distance = Cartesian3.magnitude(camera.position);
      const scale = Math.max(factor, TOUCH_MIN_DISTANCE_M / distance);
      camera.position = Cartesian3.multiplyByScalar(camera.position, scale, new Cartesian3());
    } else if (mode === 'pilot') {
      zoomPilot(factor);
    } else {
      runFree(() => zoomTo(viewer, findGround(findCenter(canvas)), factor));
    }
  };

  const movePair = (current: Pair) => {
    const [a, b] = [...fingers.values()];
    if (!a || !b || fingers.size !== 2) {
      return;
    }
    const now = measurePair(a, b);
    const factor = (current.last.gap / now.gap) ** TOUCH_PINCH_POWER;
    current.gesture ??= recognizePair(current.start, [a, b]);
    if (mode === 'pilot') {
      zoomPilot(factor);
    } else if (current.gesture === 'tilt') {
      tilt(viewer, findGround(findCenter(canvas)), current.last.middle.y - now.middle.y);
    } else if (current.gesture === 'transform') {
      runFree(() => zoomTo(viewer, current.anchor, factor));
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

const findCenter = (canvas: HTMLCanvasElement): Finger => ({
  x: canvas.clientWidth / 2,
  y: canvas.clientHeight / 2,
});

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

/** Multiplies the distance to a point by a factor. */
function zoomTo(viewer: Viewer, anchor: Cartesian3, factor: number): void {
  const { camera } = viewer;
  const offset = Cartesian3.subtract(camera.positionWC, anchor, new Cartesian3());
  const distance = Cartesian3.magnitude(offset);
  const scale = Math.max(factor, Math.min(TOUCH_MIN_DISTANCE_M / distance, 1));
  Cartesian3.multiplyByScalar(offset, scale, offset);
  placeCamera(viewer, Cartesian3.add(anchor, offset, offset));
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

/** Moves the camera without turning it, and keeps the horizon level. */
function placeCamera(viewer: Viewer, destination: Cartesian3): void {
  const { heading, pitch } = viewer.camera;
  viewer.camera.setView({ destination, orientation: { heading, pitch, roll: 0 } });
}
