/** What the gestures on the preview ask for. */
export interface OrbitMoves {
  /** Angles in radians. */
  turn: (heading: number, pitch: number) => void;
  /** Under 1 to come closer. */
  zoom: (factor: number) => void;
  /** Movement as shares of the height of the view, right and down. */
  pan: (share: [number, number]) => void;
}

const TURN_PER_PIXEL = 0.01;
const WHEEL_ZOOM = 0.0015;
const KEY_TURN = 0.15;
const KEY_ZOOM = 1.2;

interface Point {
  x: number;
  y: number;
}

/**
 * Like on the map: a finger or a drag turns, two fingers, or Ctrl or Shift and a drag, move, a pinch or the wheel zoom.
 * The arrows and the keys + and - do the same. Returns a function that stops listening.
 */
export function listenToOrbit(element: HTMLElement, moves: OrbitMoves): () => void {
  const stop = new AbortController();
  const options = { signal: stop.signal };
  const pointers = new Map<number, Point>();
  element.addEventListener(
    'pointerdown',
    (event) => {
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    options,
  );
  element.addEventListener(
    'pointermove',
    (event) => {
      if (pointers.has(event.pointerId)) {
        drag(element, pointers, event, moves);
      }
    },
    options,
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    element.addEventListener(type, (event) => pointers.delete(event.pointerId), options);
  }
  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      moves.zoom(Math.exp(event.deltaY * WHEEL_ZOOM * (event.deltaMode === 1 ? 30 : 1)));
    },
    { ...options, passive: false },
  );
  element.addEventListener('keydown', (event) => pressKey(event, moves), options);
  element.addEventListener('contextmenu', (event) => event.preventDefault(), options);
  return () => stop.abort();
}

function drag(
  element: HTMLElement,
  pointers: Map<number, Point>,
  event: PointerEvent,
  moves: OrbitMoves,
): void {
  const before = [...pointers.values()];
  const previous = pointers.get(event.pointerId)!;
  const current = { x: event.clientX, y: event.clientY };
  pointers.set(event.pointerId, current);
  const height = element.clientHeight;
  const dx = current.x - previous.x;
  const dy = current.y - previous.y;
  if (pointers.size === 1) {
    if (event.ctrlKey || event.shiftKey || event.metaKey || (event.buttons & 6) !== 0) {
      moves.pan([dx / height, dy / height]);
    } else {
      // The pilot turns with the finger, as if it were held: the camera goes the other way round.
      moves.turn(dx * TURN_PER_PIXEL, -dy * TURN_PER_PIXEL);
    }
    return;
  }
  const after = [...pointers.values()];
  const spread = ([a, b]: Point[]) => Math.hypot(a!.x - b!.x, a!.y - b!.y);
  if (spread(after) > 0) {
    moves.zoom(spread(before) / spread(after));
  }
  // The middle of two fingers moves by half of what one of them does.
  moves.pan([dx / 2 / height, dy / 2 / height]);
}

function pressKey(event: KeyboardEvent, moves: OrbitMoves): void {
  const move = {
    ArrowLeft: () => moves.turn(KEY_TURN, 0),
    ArrowRight: () => moves.turn(-KEY_TURN, 0),
    ArrowUp: () => moves.turn(0, -KEY_TURN),
    ArrowDown: () => moves.turn(0, KEY_TURN),
    '+': () => moves.zoom(1 / KEY_ZOOM),
    '-': () => moves.zoom(KEY_ZOOM),
  }[event.key];
  if (move) {
    event.preventDefault();
    event.stopPropagation();
    move();
  }
}
