import type { Viewer } from 'cesium';
import { MOUSE_SMOOTHING_MS } from '../config';

const DONE_THRESHOLD_PX = 0.5;

/**
 * Softens the mouse drags on the map.
 *
 * The real events are held back, then replayed to Cesium in small steps, one per frame. The motion
 * covers the same distance and stops shortly after the mouse, unlike the inertia of Cesium.
 */
export function smoothMouseInput(viewer: Viewer): void {
  const canvas = viewer.canvas;
  const replayed = new WeakSet<Event>();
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
    if (!frameRequested && drag) {
      frameRequested = true;
      requestAnimationFrame(onFrame);
    }
  };

  const onFrame = (nowMs: number) => {
    const ratio = 1 - Math.exp(-Math.min(nowMs - lastFrameMs, 100) / MOUSE_SMOOTHING_MS);
    lastFrameMs = nowMs;
    frameRequested = false;
    stepDrag(ratio);
    requestFrame();
  };

  /** Hides a real event from Cesium. */
  const hold = (event: Event) => {
    event.stopImmediatePropagation();
    if (!drag) {
      lastFrameMs = performance.now();
    }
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

  const options = { capture: true };
  canvas.addEventListener('pointerdown', onPointerDown, options);
  canvas.addEventListener('pointermove', onPointerMove, options);
  canvas.addEventListener('pointerup', onPointerUp, options);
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
