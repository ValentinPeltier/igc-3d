const MAX_DELAY_MS = 350;
const MAX_DISTANCE_PX = 30;
/** A finger that moves more than this is a drag, such as the zoom with one finger. */
const MAX_DRAG_PX = 10;

interface Press {
  timeMs: number;
  x: number;
  y: number;
}

const isNear = (press: Press, event: PointerEvent, limitPx: number) =>
  Math.hypot(event.clientX - press.x, event.clientY - press.y) < limitPx;

/**
 * Calls the action on a double click or a double tap, unless the second one becomes a drag.
 * Safari on iPhone does not reliably send dblclick: the presses are counted instead.
 */
export function onDoubleTap(element: HTMLElement, action: () => void): void {
  let first: Press | null = null;
  let second: Press | null = null;
  const onPointerDown = (event: PointerEvent) => {
    second = null;
    if (!event.isPrimary || !(event.target instanceof Node) || !element.contains(event.target)) {
      first = null;
      return;
    }
    const press = { timeMs: event.timeStamp, x: event.clientX, y: event.clientY };
    const isDouble =
      first !== null &&
      press.timeMs - first.timeMs < MAX_DELAY_MS &&
      isNear(first, event, MAX_DISTANCE_PX);
    second = isDouble ? press : null;
    first = isDouble ? null : press;
  };
  const onPointerUp = (event: PointerEvent) => {
    const isTap = second !== null && isNear(second, event, MAX_DRAG_PX);
    second = null;
    if (isTap) {
      action();
    }
  };
  // On the window, to see the events before the gestures of the map hold them back.
  window.addEventListener('pointerdown', onPointerDown, { capture: true });
  window.addEventListener('pointerup', onPointerUp, { capture: true });
}
