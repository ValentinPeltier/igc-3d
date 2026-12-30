const DEGREES = 180 / Math.PI;
/** Tilt of the Earth, in degrees: how far the sun goes north and south of the equator in a year. */
const TILT = 23.44;
/** Angles, in degrees, and corrections of the usual formulas of the sun, from this moment. */
const EPOCH_MS = Date.UTC(2000, 0, 1, 12);
const DAY_MS = 86_400_000;
const WINTER_SOLSTICE_MS = Date.UTC(2025, 11, 21, 12);
const SUMMER_SOLSTICE_MS = Date.UTC(2026, 5, 21, 12);
/** Halvings of the half year that find the day: the last ones are shorter than a minute. */
const DAY_SEARCH_STEPS = 20;

const sin = (degrees: number) => Math.sin(degrees / DEGREES);
const cos = (degrees: number) => Math.cos(degrees / DEGREES);
const atan2 = (y: number, x: number) => Math.atan2(y, x) * DEGREES;
const asin = (value: number) => Math.asin(Math.min(Math.max(value, -1), 1)) * DEGREES;

/**
 * Place of the sun on its possible paths, whatever the latitude. `position` goes from 0, in the middle of
 * the night, to 0.5, at its highest point, and to 1. `season` goes from 0, on its lowest path of the year in
 * the north, to 1, on its highest one.
 */
export interface SunPlace {
  position: number;
  season: number;
}

/** Direction of the sun, in degrees: clockwise from the north, and above the horizon. */
export interface SunDirection {
  azimuth: number;
  height: number;
}

/** Computes where the sun is seen from a latitude, in degrees. */
export function findSunDirection({ position, season }: SunPlace, latitude: number): SunDirection {
  const declination = (2 * season - 1) * TILT;
  const hourAngle = (position - 0.5) * 360;
  const azimuth = atan2(
    -cos(declination) * sin(hourAngle),
    sin(declination) * cos(latitude) - cos(declination) * cos(hourAngle) * sin(latitude),
  );
  const height = asin(
    sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle),
  );
  return { azimuth: (azimuth + 360) % 360, height };
}

/** Finds the place of the sun in a direction. The season is out of 0 to 1 where the sun never goes. */
export function findSunPlace({ azimuth, height }: SunDirection, latitude: number): SunPlace {
  const declination = asin(
    sin(latitude) * sin(height) + cos(latitude) * cos(height) * cos(azimuth),
  );
  const hourAngle = atan2(
    -sin(azimuth) * cos(height),
    sin(height) * cos(latitude) - cos(height) * cos(azimuth) * sin(latitude),
  );
  return { position: 0.5 + hourAngle / 360, season: (declination / TILT + 1) / 2 };
}

/** Finds a moment when the sun is at this place, for a longitude in degrees. */
export function findSunTime({ position, season }: SunPlace, longitude: number): number {
  const declination = (2 * season - 1) * TILT;
  let [from, to] = [WINTER_SOLSTICE_MS, SUMMER_SOLSTICE_MS];
  for (let step = 0; step < DAY_SEARCH_STEPS; step += 1) {
    const middle = (from + to) / 2;
    if (describeSun(middle).declination < declination) {
      from = middle;
    } else {
      to = middle;
    }
  }
  // The day when the sun is in this direction the closest to that moment.
  const timeOfDay = (position - (longitude + describeSun(from).advance) / 360) * DAY_MS;
  return Math.round((from - timeOfDay) / DAY_MS) * DAY_MS + timeOfDay;
}

/**
 * Low precision formulas of the Astronomical Almanac. `advance` is how far, in degrees, the sun is ahead of
 * the clock: up to 4 in the year.
 */
function describeSun(timeMs: number): { declination: number; advance: number } {
  const days = (timeMs - EPOCH_MS) / DAY_MS;
  const anomaly = 357.529 + 0.98560028 * days;
  const mean = 280.459 + 0.98564736 * days;
  const longitude = mean + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly);
  const rightAscension = atan2(cos(TILT) * sin(longitude), cos(longitude));
  const advance = (((mean - rightAscension + 180) % 360) + 360) % 360 - 180;
  return { declination: asin(sin(TILT) * sin(longitude)), advance };
}
