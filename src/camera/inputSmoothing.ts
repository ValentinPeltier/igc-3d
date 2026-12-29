import type { Viewer } from 'cesium';
import { MOUSE_SMOOTHING_MS } from '../config';
import { createWheelAcceleration } from './wheelAcceleration';

const DONE_THRESHOLD_PX = 0.5;
const PIXELS_PER_LINE = 40;
const PIXELS_PER_PAGE = 120;

/**
 * Softens the mouse wheel and mouse drags on the map.
 *
 * The real events are held back, then replayed to Cesium in small steps, one per frame. The motion
 * covers the same distance and stops shortly after the mouse, unlike the inertia of Cesium.
 */
export function smoothMouseInput(viewer: Viewer): void {
  const canvas = viewer.canvas;
  const accelerateWheel = createWheelAcceleration();
  const replayed = new WeakSet<Event>();
  let wheel: { event: WheelEvent; remaining: number } | null = null;
  let drag: { target: PointerEvent; x: number; y: number; up: PointerEvent | null } | null = null;
  let lastFrameMs = 0;
  let frameRequested = false;

  const replay = (event: Event) => {
    replayed.add(event);
    canvas.dispatchEvent(event);
  };

  const finishDrag = () => {
    const up = drag?.up;
    drag = null;
    if (up) {
      replay(copyPointerEvent(up, up.clientX, up.clientY));
    }
  };

  const stepWheel = (ratio: number) => {
    if (!wheel) {
      return;
    }
    const isDone = Math.abs(wheel.remaining) < DONE_THRESHOLD_PX;
    const step = isDone ? wheel.remaining : wheel.remaining * ratio;
    replay(copyWheelEvent(wheel.event, step));
    wheel = isDone ? null : { ...wheel, remaining: wheel.remaining - step };
  };

  const stepDrag = (ratio: number) => {
    if (!drag) {
      return;
    }
    const { target } = drag;
    const distance = Math.hypot(target.clientX - drag.x, target.clientY - drag.y);
    if (distance > 0) {
      const applied = distance < DONE_THRESHOLD_PX ? 1 : ratio;
      drag.x += (target.clientX - drag.x) * applied;
      drag.y += (target.clientY - drag.y) * applied;
      replay(copyPointerEvent(target, drag.x, drag.y));
    } else if (drag.up) {
      finishDrag();
    }
  };

  const requestFrame = () => {
    if (!frameRequested && (wheel || drag)) {
      frameRequested = true;
      requestAnimationFrame(onFrame);
    }
  };

  const onFrame = (nowMs: number) => {
    const ratio = 1 - Math.exp(-Math.min(nowMs - lastFrameMs, 100) / MOUSE_SMOOTHING_MS);
    lastFrameMs = nowMs;
    frameRequested = false;
    stepWheel(ratio);
    stepDrag(ratio);
    requestFrame();
  };

  /** Hides a real event from Cesium. */
  const hold = (event: Event) => {
    event.stopImmediatePropagation();
    if (!wheel && !drag) {
      lastFrameMs = performance.now();
    }
  };

  const onWheel = (event: WheelEvent) => {
    if (replayed.has(event)) {
      return;
    }
    event.preventDefault();
    hold(event);
    const deltaPx = accelerateWheel(toPixels(event), event.timeStamp);
    wheel = { event, remaining: (wheel?.remaining ?? 0) + deltaPx };
    requestFrame();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (replayed.has(event) || event.pointerType !== 'mouse') {
      return;
    }
    finishDrag();
    lastFrameMs = performance.now();
    drag = { target: event, x: event.clientX, y: event.clientY, up: null };
    requestFrame();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (replayed.has(event) || !drag || event.pointerType !== 'mouse') {
      return;
    }
    hold(event);
    if (!drag.up) {
      drag.target = event;
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (replayed.has(event) || !drag || event.pointerType !== 'mouse') {
      return;
    }
    hold(event);
    drag.up = event;
  };

  const options = { capture: true, passive: false };
  canvas.addEventListener('wheel', onWheel, options);
  canvas.addEventListener('pointerdown', onPointerDown, options);
  canvas.addEventListener('pointermove', onPointerMove, options);
  canvas.addEventListener('pointerup', onPointerUp, options);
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

function copyWheelEvent(event: WheelEvent, deltaY: number): WheelEvent {
  return new WheelEvent('wheel', {
    ...copyMouseFields(event),
    clientX: event.clientX,
    clientY: event.clientY,
    deltaY,
    deltaMode: WheelEvent.DOM_DELTA_PIXEL,
  });
}

function copyPointerEvent(event: PointerEvent, clientX: number, clientY: number): PointerEvent {
  return new PointerEvent(event.type === 'pointerup' ? 'pointerup' : 'pointermove', {
    ...copyMouseFields(event),
    clientX,
    clientY,
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    isPrimary: event.isPrimary,
  });
}

function copyMouseFields(event: MouseEvent): MouseEventInit {
  return {
    bubbles: true,
    cancelable: true,
    button: event.button,
    buttons: event.buttons,
    ctrlKey: event.ctrlKey,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
    metaKey: event.metaKey,
  };
}
