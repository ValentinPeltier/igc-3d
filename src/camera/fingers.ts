import { TILT_MIN_MOVE_PX, TWIST_MIN_DEG } from '../config';

export interface Finger {
  x: number;
  y: number;
}

/** Two fingers on the screen, from the first to the second. */
export interface FingerPair {
  middle: Finger;
  gap: number;
  /** Direction from the first finger to the second, in radians. */
  angle: number;
}

/** What two fingers do: move, zoom and turn the map together, or tilt the camera. */
export type PairGesture = 'transform' | 'tilt';

const MIN_GAP_PX = 20;

/** Measures two fingers. */
export function measurePair(a: Finger, b: Finger): FingerPair {
  return {
    middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    gap: Math.max(Math.hypot(b.x - a.x, b.y - a.y), MIN_GAP_PX),
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

/** Recognizes the gesture of two fingers, or returns null while they have not moved enough. */
export function recognizePair(
  start: readonly [Finger, Finger],
  now: readonly [Finger, Finger],
): PairGesture | null {
  const [a, b] = [0, 1].map((finger) => ({
    x: now[finger]!.x - start[finger]!.x,
    y: now[finger]!.y - start[finger]!.y,
  })) as [Finger, Finger];
  const farthest = Math.max(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y));
  if (farthest < TILT_MIN_MOVE_PX) {
    return null;
  }
  const nearest = Math.min(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y));
  // The browser reports the fingers one after the other: the second one may be about to move.
  if (nearest < TILT_MIN_MOVE_PX / 2 && farthest < 3 * TILT_MIN_MOVE_PX) {
    return null;
  }
  const isVertical = [a, b].every((move) => Math.abs(move.y) > 1.5 * Math.abs(move.x));
  const isTogether = a.y * b.y > 0 && Math.min(Math.abs(a.y), Math.abs(b.y)) > 0.4 * farthest;
  return isVertical && isTogether ? 'tilt' : 'transform';
}

/** Smallest turn from one angle to another, in radians. */
export function turnBetween(from: number, to: number): number {
  const turn = to - from;
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}

/** True when the fingers turned enough: a pinch always turns them a little. */
export const isTwisted = (turn: number) => Math.abs(turn) > (TWIST_MIN_DEG * Math.PI) / 180;
