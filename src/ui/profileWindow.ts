import { PROFILE_MIN_SPAN_S } from '../config';

/** Part of the flight shown by the altitude profile, in seconds from its start. */
export interface ProfileWindow {
  start: number;
  end: number;
}

/** Zooms so that the moment at `ratio` (0 on the left, 1 on the right) stays in place. */
export function zoomWindow(
  { start, end }: ProfileWindow,
  factor: number,
  ratio: number,
  duration: number,
): ProfileWindow {
  const span = end - start;
  const shortest = Math.min(PROFILE_MIN_SPAN_S, duration);
  const newSpan = Math.min(Math.max(span / factor, shortest), duration);
  return placeWindow(start + ratio * (span - newSpan), newSpan, duration);
}

/** Moves the window by a share of its width. */
export function panWindow(
  { start, end }: ProfileWindow,
  share: number,
  duration: number,
): ProfileWindow {
  return placeWindow(start + share * (end - start), end - start, duration);
}

/** Moves the window only if a moment is outside, and then puts it near the left side. */
export function revealTime(window: ProfileWindow, time: number, duration: number): ProfileWindow {
  const { start, end } = window;
  if (time >= start && time <= end) {
    return window;
  }
  return placeWindow(time - (end - start) * 0.1, end - start, duration);
}

function placeWindow(start: number, span: number, duration: number): ProfileWindow {
  const placed = Math.min(Math.max(start, 0), duration - span);
  return { start: placed, end: placed + span };
}
