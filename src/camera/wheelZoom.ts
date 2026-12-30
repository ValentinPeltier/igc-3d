import { WHEEL_SMOOTHING_MS, WHEEL_ZOOM_PX } from '../config';
import type { ScreenPoint } from './cameraMoves';

const DONE_THRESHOLD_PX = 0.5;
const PIXELS_PER_LINE = 40;
const PIXELS_PER_PAGE = 120;

/**
 * Zooms with the mouse wheel, in small steps that cover each notch in a few frames. All the notches count as
 * much, slow or fast. CesiumJS never sees them: its own zoom has a lowest speed, which is too fast from close.
 * `zoom` receives its strength, over 0 to move away, and the place of the mouse on the map.
 */
export function zoomWithWheel(
  canvas: HTMLCanvasElement,
  zoom: (strength: number, mouse: ScreenPoint) => void,
): void {
  let remainingPx = 0;
  let mouse: ScreenPoint = { x: 0, y: 0 };
  let lastFrameMs = 0;
  let isMoving = false;

  const onFrame = (nowMs: number) => {
    const elapsedMs = Math.min(Math.max(nowMs - lastFrameMs, 0), 100);
    lastFrameMs = nowMs;
    const isDone = Math.abs(remainingPx) < DONE_THRESHOLD_PX;
    const step = isDone ? remainingPx : remainingPx * (1 - Math.exp(-elapsedMs / WHEEL_SMOOTHING_MS));
    remainingPx -= step;
    zoom(step / WHEEL_ZOOM_PX, mouse);
    isMoving = !isDone;
    if (isMoving) {
      requestAnimationFrame(onFrame);
    }
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const bounds = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    if (!isMoving) {
      isMoving = true;
      lastFrameMs = performance.now();
      requestAnimationFrame(onFrame);
    }
    remainingPx += toPixels(event);
  };
  canvas.addEventListener('wheel', onWheel, { capture: true, passive: false });
}

function toPixels(event: WheelEvent): number {
  switch (event.deltaMode) {
    case WheelEvent.DOM_DELTA_LINE:
      return event.deltaY * PIXELS_PER_LINE;
    case WheelEvent.DOM_DELTA_PAGE:
      return event.deltaY * PIXELS_PER_PAGE;
    default:
      return event.deltaY;
  }
}
