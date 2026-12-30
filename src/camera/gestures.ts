import {
  CameraEventType,
  KeyboardEventModifier,
  type ScreenSpaceCameraController,
  type Viewer,
} from 'cesium';
import {
  MOUSE_ROTATE_RATE,
  TOUCH_ROTATE_RATE,
  ZOOM_MAX_DISTANCE_M,
} from '../config';
import { FreeZoom } from './freeZoom';
import { findCenter, findGround, pickGround, type ScreenPoint, zoomFollowing, zoomTo } from './cameraMoves';
import { createTouchGestures, type TouchMode, type Zooms } from './touchGestures';
import { zoomWithWheel } from './wheelZoom';

// Cesium has no public setting for the rotation speed: this private field is its upper limit,
// which is always reached when the camera turns around a point.
type TunableController = ScreenSpaceCameraController & { _maximumRotateRate: number };

/** Mouse and touch gestures of the camera. */
export interface Gestures {
  /** Follows the zooms of the free camera. */
  freeZoom: FreeZoom;
  /** Nothing moves the camera. */
  block: () => void;
  /** The camera turns around the paraglider and never moves away from it. */
  applyFollowGestures: () => void;
  /** The camera can move: a drag of the mouse turns it, and one finger moves it as on a map. */
  applyFreeGestures: () => void;
  /** The fingers only zoom: the pilot view does the rest. `zoom` receives a strength, under 0 to get closer. */
  applyPilotGestures: (zoom: (strength: number) => void) => void;
}

/** Prepares the gestures of the map. Must be called before any other change to the controller. */
export function createGestures(viewer: Viewer): Gestures {
  const controller = viewer.scene.screenSpaceCameraController;
  const { tiltEventTypes, rotateEventTypes } = controller;
  tuneCameraSensitivity(viewer);
  // Shift + drag turns the head of the camera, which leaves the horizon at an angle.
  controller.enableLook = false;
  // The right drag of the mouse is the zoom of Cesium.
  controller.maximumZoomDistance = ZOOM_MAX_DISTANCE_M;
  // Ctrl + click opens the context menu on a Mac.
  viewer.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  readCommandAsCtrl(viewer.canvas);

  const freeZoom = new FreeZoom(viewer);
  const zooms: Zooms = {
    follow: (strength) => zoomFollowing(viewer, strength),
    free: (strength, anchor) =>
      freeZoom.measure((distanceM) => zoomTo(viewer, anchor, strength, distanceM)),
    pilot: () => undefined,
  };
  const applyTouchMode = createTouchGestures(viewer, zooms, () => freeZoom.locate());
  let mode: TouchMode = 'off';
  const setMode = (newMode: TouchMode) => {
    mode = newMode;
    applyTouchMode(newMode);
  };
  zoomWithWheel(viewer.canvas, (strength, mouse) => {
    if (mode === 'free') {
      zooms.free(strength, findWheelAnchor(viewer, mouse));
    } else if (mode !== 'off') {
      zooms[mode](strength);
    }
  });

  return {
    freeZoom,
    block() {
      setMode('off');
      controller.enableInputs = false;
    },
    applyFollowGestures() {
      setMode('follow');
      controller.enableInputs = true;
      controller.tiltEventTypes = tiltEventTypes;
      controller.rotateEventTypes = rotateEventTypes;
      controller.zoomEventTypes = [CameraEventType.RIGHT_DRAG];
    },
    applyFreeGestures() {
      controller.enableInputs = true;
      // The names are misleading: "tilt" turns the camera around the point it looks at, and
      // "rotate" spins the globe, which the user sees as moving the camera.
      controller.tiltEventTypes = [CameraEventType.LEFT_DRAG];
      // Moves the camera: with Ctrl or Shift, or with the button of the wheel, whatever is held with it.
      controller.rotateEventTypes = [
        { eventType: CameraEventType.LEFT_DRAG, modifier: KeyboardEventModifier.CTRL },
        { eventType: CameraEventType.LEFT_DRAG, modifier: KeyboardEventModifier.SHIFT },
        CameraEventType.MIDDLE_DRAG,
        { eventType: CameraEventType.MIDDLE_DRAG, modifier: KeyboardEventModifier.CTRL },
        { eventType: CameraEventType.MIDDLE_DRAG, modifier: KeyboardEventModifier.SHIFT },
      ];
      controller.zoomEventTypes = [CameraEventType.RIGHT_DRAG];
      setMode('free');
    },
    applyPilotGestures(zoom) {
      zooms.pilot = zoom;
      setMode('pilot');
    },
  };
}

/** The Command key of a Mac acts as Ctrl, which is the only one of the two that CesiumJS knows. */
function readCommandAsCtrl(canvas: HTMLCanvasElement): void {
  for (const type of ['pointerdown', 'pointermove', 'pointerup'] as const) {
    canvas.addEventListener(
      type,
      (event) => {
        if (event.metaKey) {
          Object.defineProperty(event, 'ctrlKey', { value: true });
        }
      },
      { capture: true },
    );
  }
}

/** Point of the ground under the mouse, or in the middle of the map when the mouse is on the sky. */
function findWheelAnchor(viewer: Viewer, mouse: ScreenPoint) {
  return pickGround(viewer, mouse) ?? findGround(viewer, findCenter(viewer.canvas));
}

/** Sets the rotation speed, which differs between mouse and touch, and stops zoom inertia. */
function tuneCameraSensitivity(viewer: Viewer): void {
  const controller = viewer.scene.screenSpaceCameraController as TunableController;
  // 0 still leaves a short drift: Cesium only skips inertia from 1 upwards.
  controller.inertiaZoom = 1;

  const applyFor = (isTouch: boolean) => {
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
}
