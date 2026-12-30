import {
  CameraEventType,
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
import { FreeZoom } from './freeZoom';
import { createTouchGestures, type TouchMode } from './touchGestures';

// Cesium has no public setting for the rotation speed: this private field is its upper limit,
// which is always reached when the camera turns around a point.
type TunableController = ScreenSpaceCameraController & { _maximumRotateRate: number };

/** Mouse and touch gestures of the camera. */
export interface Gestures {
  /** Follows the zooms of the free camera. */
  freeZoom: FreeZoom;
  /** The camera turns around the paraglider and never moves away from it. */
  applyFollowGestures: () => void;
  /** The camera can move: a drag of the mouse turns it, and one finger moves it as on a map. */
  applyFreeGestures: () => void;
  /** The fingers only zoom: the pilot view does the rest. `zoom` receives a factor, under 1 to get closer. */
  applyPilotGestures: (zoom: (factor: number) => void) => void;
}

/** Prepares the gestures of the map. Must be called before any other change to the controller. */
export function createGestures(viewer: Viewer): Gestures {
  const controller = viewer.scene.screenSpaceCameraController;
  const { tiltEventTypes, rotateEventTypes, zoomEventTypes } = controller;
  tuneCameraSensitivity(viewer);
  // Shift + drag turns the head of the camera, which leaves the horizon at an angle.
  controller.enableLook = false;
  // Ctrl + click opens the context menu on a Mac.
  viewer.canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const freeZoom = new FreeZoom(viewer);
  let zoomPilot: (factor: number) => void = () => undefined;
  const setTouchMode: (mode: TouchMode) => void = createTouchGestures(viewer, {
    runFree: (zoom) => freeZoom.measure(zoom),
    zoomPilot: (factor) => zoomPilot(factor),
  });

  return {
    freeZoom,
    applyFollowGestures() {
      setTouchMode('follow');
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
      controller.zoomEventTypes = [CameraEventType.WHEEL, CameraEventType.RIGHT_DRAG];
      setTouchMode('free');
    },
    applyPilotGestures(zoom) {
      zoomPilot = zoom;
      setTouchMode('pilot');
    },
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
