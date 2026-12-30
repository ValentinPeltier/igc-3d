import type { Flight } from '../igc/types';

const DAY_MS = 86_400_000;
/** The imposed sun always takes the path of this day, the longest one: its position depends on no date. */
const SUN_PATH_DAY_MS = Date.UTC(2026, 5, 21);

/** Moment whose sun lights the map, from the moment of the flight on screen. */
export function findLightTime(flight: Pick<Flight, 'hasDate'>, timeMs: number): number {
  return flight.hasDate ? timeMs : toSummer(timeMs);
}

/**
 * Moment that puts the sun at a position of its path: 0 and 1 are the middle of the night, and 0.5 is its
 * highest point.
 */
export function findSunPositionTime(position: number, longitude: number): number {
  return SUN_PATH_DAY_MS + (position - longitude / 360) * DAY_MS;
}

/** Without a date, the season is unknown: a day of June avoids an invented night. */
function toSummer(timeMs: number): number {
  const year = new Date(timeMs).getUTCFullYear();
  return Date.UTC(year, 5, 21) + (((timeMs % DAY_MS) + DAY_MS) % DAY_MS);
}
