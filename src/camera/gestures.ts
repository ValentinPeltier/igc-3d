import {
  CameraEventType,
  Cartesian2,
  Cartesian3,
  KeyboardEventModifier,
  type ScreenSpaceCameraController,
  type Viewer,
} from 'cesium';
import {
  MOUSE_ROTATE_RATE,
  MOUSE_ZOOM_FACTOR,
  TOUCH_ROTATE_RATE,
  TOUCH_ZOOM_FACTOR,
} from '../config';

// Cesium has no public setting for the rotation speed: this private field is its upper limit,
// which is always reached when the camera turns around a point.
type TunableController = ScreenSpaceCameraController & { _maximumRotateRate: number };

/** Mouse and touch gestures of the camera. */
export interface Gestures {
  /** The camera turns around the paraglider and never moves away from it. */
  applyFollowGestures: () => void;
  /** The camera turns around the point it looks at, and can move. */
  applyFreeGestures: () => void;
}

/** Prepares the gestures of the map. Must be called before any other change to the controller. */
export function createGestures(viewer: Viewer): Gestures {
  const controller = viewer.scene.screenSpaceCameraController;
  const { tiltEventTypes, rotateEventTypes, zoomEventTypes } = controller;
  tuneCameraSensitivity(viewer);
  // Ctrl + click opens the context menu on a Mac.
  viewer.canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  let disableTwoFingerPan: (() => void) | null = null;

  return {
    applyFollowGestures() {
      disableTwoFingerPan?.();
      disableTwoFingerPan = null;
      controller.tiltEventTypes = tiltEventTypes;
      controller.rotateEventTypes = rotateEventTypes;
      controller.zoomEventTypes = zoomEventTypes;
    },
    applyFreeGestures() {
      // The names are misleading: "tilt" turns the camera around the point it looks at, and
      // "rotate" spins the globe, which the user sees as moving the camera.
      controller.tiltEventTypes = [CameraEventType.LEFT_DRAG, CameraEventType.MIDDLE_DRAG];
      controller.rotateEventTypes = [
        { eventType: CameraEventType.LEFT_DRAG, modifier: KeyboardEventModifier.CTRL },
      ];
      // Pinch is only used for zoom here; two-finger panning is handled separately.
      controller.zoomEventTypes = [
        CameraEventType.WHEEL,
        CameraEventType.PINCH,
        CameraEventType.RIGHT_DRAG,
      ];
      disableTwoFingerPan ??= enableTwoFingerPan(viewer);
    },
  };
}

/** Moves the camera with two fingers, keeping the ground under them. Returns a disable function. */
export function enableTwoFingerPan(viewer: Viewer): () => void {
  const { canvas, camera, scene } = viewer;
  const pointers = new Map<number, Cartesian2>();

  const findMiddle = (): Cartesian2 | null => {
    const [a, b] = [...pointers.values()];
    return a && b && pointers.size === 2
      ? new Cartesian2((a.x + b.x) / 2, (a.y + b.y) / 2)
      : null;
  };
  const pickGround = (position: Cartesian2): Cartesian3 | undefined => {
    const ray = camera.getPickRay(position);
    return ray && scene.globe.pick(ray, scene);
  };
  const readPosition = (event: PointerEvent): Cartesian2 => {
    const bounds = canvas.getBoundingClientRect();
    return new Cartesian2(event.clientX - bounds.left, event.clientY - bounds.top);
  };

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      pointers.set(event.pointerId, readPosition(event));
    }
  };
  const onMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) {
      return;
    }
    const previousMiddle = findMiddle();
    pointers.set(event.pointerId, readPosition(event));
    const middle = findMiddle();
    const from = previousMiddle && pickGround(previousMiddle);
    const to = middle && pickGround(middle);
    if (!from || !to) {
      return;
    }
    const move = Cartesian3.subtract(from, to, new Cartesian3());
    const { heading, pitch, roll } = camera;
    camera.setView({
      destination: Cartesian3.add(camera.positionWC, move, new Cartesian3()),
      orientation: { heading, pitch, roll },
    });
  };
  const onEnd = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onEnd);
  canvas.addEventListener('pointercancel', onEnd);
  return () => {
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onEnd);
    canvas.removeEventListener('pointercancel', onEnd);
  };
}

/** Sets the zoom and rotation speeds, which differ between mouse and touch, and stops zoom inertia. */
function tuneCameraSensitivity(viewer: Viewer): void {
  const controller = viewer.scene.screenSpaceCameraController as TunableController;
  // 0 still leaves a short drift: Cesium only skips inertia from 1 upwards.
  controller.inertiaZoom = 1;

  const applyFor = (isTouch: boolean) => {
    controller.zoomFactor = isTouch ? TOUCH_ZOOM_FACTOR : MOUSE_ZOOM_FACTOR;
    controller._maximumRotateRate = isTouch ? TOUCH_ROTATE_RATE : MOUSE_ROTATE_RATE;
  };
  applyFor(false);
  // Some computers have both a mouse and a touch screen: follow the pointer in use.
  const options = { capture: true, passive: true };
  viewer.canvas.addEventListener(
    'pointerdown',
    (event) => applyFor(event.pointerType === 'touch'),
    options,
  );
  viewer.canvas.addEventListener('wheel', () => applyFor(false), options);
}
