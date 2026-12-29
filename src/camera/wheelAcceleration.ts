import { WHEEL_MEMORY_MS, WHEEL_MIN_GAIN, WHEEL_RAMP_PX } from '../config';

/**
 * Creates a function that makes the zoom gentle for a single wheel notch, and stronger and stronger
 * when notches follow each other quickly, up to the full wheel movement.
 */
export function createWheelAcceleration(): (deltaPx: number, timeMs: number) => number {
  let momentum = 0;
  let lastTimeMs = Number.NEGATIVE_INFINITY;
  let lastDirection = 0;

  return (deltaPx, timeMs) => {
    const direction = Math.sign(deltaPx);
    if (direction !== lastDirection) {
      momentum = 0;
    }
    momentum *= Math.exp(-(timeMs - lastTimeMs) / WHEEL_MEMORY_MS);
    const gain = WHEEL_MIN_GAIN + (1 - WHEEL_MIN_GAIN) * momentum;
    // This movement strengthens the next ones, not itself.
    momentum = Math.min(1, momentum + Math.abs(deltaPx) / WHEEL_RAMP_PX);
    lastTimeMs = timeMs;
    lastDirection = direction;
    return deltaPx * gain;
  };
}
