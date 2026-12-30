import type { Flight } from '../igc/types';

const DAY_MS = 86_400_000;

/** Moment whose sun lights the map, from the moment of the flight on screen. */
export function findLightTime(flight: Pick<Flight, 'hasDate'>, timeMs: number): number {
  return flight.hasDate ? timeMs : toSummer(timeMs);
}

/** Without a date, the season is unknown: a day of June avoids an invented night. */
function toSummer(timeMs: number): number {
  const year = new Date(timeMs).getUTCFullYear();
  return Date.UTC(year, 5, 21) + (((timeMs % DAY_MS) + DAY_MS) % DAY_MS);
}
