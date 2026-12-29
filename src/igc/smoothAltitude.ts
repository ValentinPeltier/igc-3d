import {
  SPIKE_CONTEXT_POINTS,
  SPIKE_GOOD_MISMATCH,
  SPIKE_MAX_DURATION_S,
  SPIKE_MAX_MISMATCH,
} from '../config';

/** An altitude at a given time, in milliseconds and metres. */
export interface AltitudeSample {
  timeMs: number;
  altitude: number;
}

/**
 * Replaces the short GPS altitude errors by a straight line between the good points around them.
 *
 * A GPS error is a sudden jump followed by a slower and slower return to the real altitude. A speed
 * limit alone would keep the end of that return, so the error ends where the line that replaces it
 * has the same slope as the flight before and after. Without such a point, the altitude did not
 * come back: it is a real manoeuvre, and nothing changes.
 */
export function smoothAltitudeSpikes<T extends AltitudeSample>(
  samples: readonly T[],
  minSpeedChange: number,
): T[] {
  const result = [...samples];
  let index = 1;
  while (index < result.length - 1) {
    const end = isSuddenJump(result, index, minSpeedChange) ? findSpikeEnd(result, index) : null;
    if (end === null) {
      index += 1;
    } else {
      interpolate(result, index - 1, end);
      index = end;
    }
  }
  return result;
}

function isSuddenJump(
  samples: readonly AltitudeSample[],
  index: number,
  minSpeedChange: number,
): boolean {
  const change = slope(samples, index - 1, index) - slopeBefore(samples, index - 1);
  return Math.abs(change) > minSpeedChange;
}

function findSpikeEnd(samples: readonly AltitudeSample[], jumpIndex: number): number | null {
  const start = jumpIndex - 1;
  const speedBefore = slopeBefore(samples, start);
  let bestEnd: number | null = null;
  let bestMismatch = SPIKE_MAX_MISMATCH;

  for (let end = jumpIndex + 1; end < samples.length; end += 1) {
    if (samples[end]!.timeMs - samples[start]!.timeMs > SPIKE_MAX_DURATION_S * 1000) {
      break;
    }
    const speed = slope(samples, start, end);
    const contextEnd = Math.min(samples.length - 1, end + SPIKE_CONTEXT_POINTS);
    const speedAfter = contextEnd > end ? slope(samples, end, contextEnd) : speed;
    const mismatch = Math.abs(speed - speedBefore) + Math.abs(speed - speedAfter);
    if (mismatch < bestMismatch) {
      bestMismatch = mismatch;
      bestEnd = end;
    }
    if (mismatch < SPIKE_GOOD_MISMATCH) {
      break;
    }
  }
  return bestEnd;
}

function slopeBefore(samples: readonly AltitudeSample[], index: number): number {
  const contextStart = Math.max(0, index - SPIKE_CONTEXT_POINTS);
  return contextStart < index ? slope(samples, contextStart, index) : 0;
}

/** Vertical speed between two samples, in m/s. */
function slope(samples: readonly AltitudeSample[], from: number, to: number): number {
  const a = samples[from]!;
  const b = samples[to]!;
  return ((b.altitude - a.altitude) * 1000) / (b.timeMs - a.timeMs);
}

function interpolate<T extends AltitudeSample>(samples: T[], from: number, to: number): void {
  const start = samples[from]!;
  const speed = slope(samples, from, to);
  for (let i = from + 1; i < to; i += 1) {
    const sample = samples[i]!;
    const altitude = start.altitude + (speed * (sample.timeMs - start.timeMs)) / 1000;
    samples[i] = { ...sample, altitude };
  }
}
