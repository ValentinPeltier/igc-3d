import type { ScreenSpaceCameraController, Viewer } from 'cesium';
import {
  MOUSE_ROTATE_RATE,
  MOUSE_ZOOM_FACTOR,
  TOUCH_ROTATE_RATE,
  TOUCH_ZOOM_FACTOR,
} from '../config';

// Cesium has no public setting for the rotation speed: this private field is its upper limit,
// which is always reached when the camera turns around a point.
type TunableController = ScreenSpaceCameraController & { _maximumRotateRate: number };

/** Sets the zoom and rotation speeds, which differ between mouse and touch, and stops zoom inertia. */
export function tuneCameraSensitivity(viewer: Viewer): void {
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
