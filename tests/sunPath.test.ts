import {
  Cartesian3,
  JulianDate,
  Matrix3,
  Matrix4,
  Simon1994PlanetaryPositions,
  Transforms,
} from 'cesium';
import { describe, expect, it } from 'vitest';
import { findSunDirection, findSunPlace, findSunTime } from '../src/sky/sunPath';
import { findNearestSunPlace } from '../src/ui/sunChart';

const PLACES = [0.05, 0.3, 0.5, 0.7].flatMap((position) =>
  [0, 0.3, 0.8, 1].map((season) => ({ position, season })),
);

/** Direction of the sun drawn by CesiumJS. */
function readCesiumSun(timeMs: number, longitude: number, latitude: number) {
  const time = JulianDate.fromDate(new Date(timeMs));
  const sun = Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time);
  Matrix3.multiplyByVector(Transforms.computeTemeToPseudoFixedMatrix(time)!, sun, sun);
  const frame = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(longitude, latitude));
  const local = Matrix4.multiplyByPointAsVector(
    Matrix4.inverseTransformation(frame, new Matrix4()),
    Cartesian3.normalize(sun, sun),
    new Cartesian3(),
  );
  const degrees = 180 / Math.PI;
  return {
    azimuth: (Math.atan2(local.x, local.y) * degrees + 360) % 360,
    height: Math.asin(local.z) * degrees,
  };
}

describe('sun path', () => {
  it.each([46, -34, 5])('finds the place back from the direction, at latitude %d', (latitude) => {
    for (const place of PLACES) {
      const found = findSunPlace(findSunDirection(place, latitude), latitude);
      expect(found.position).toBeCloseTo(place.position, 6);
      expect(found.season).toBeCloseTo(place.season, 6);
    }
  });

  it.each([
    [6, 46],
    [151, -34],
  ])('gives CesiumJS a moment with the chosen sun, at %d, %d', (longitude, latitude) => {
    for (const place of PLACES) {
      const wanted = findSunDirection(place, latitude);
      const drawn = readCesiumSun(findSunTime(place, longitude), longitude, latitude);
      expect(Math.abs(drawn.height - wanted.height)).toBeLessThan(0.4);
      const turn = Math.abs(drawn.azimuth - wanted.azimuth);
      // High in the sky, a small move turns the azimuth a lot.
      const shift = Math.min(turn, 360 - turn) * Math.cos((wanted.height * Math.PI) / 180);
      expect(shift).toBeLessThan(0.5);
    }
  });

  it('brings an impossible sun back to the edge of the possible ones', () => {
    const measure = (a: { azimuth: number; height: number }, b: typeof a) =>
      Math.hypot(a.azimuth - b.azimuth, a.height - b.height);
    const highest = findNearestSunPlace({ azimuth: 180, height: 90 }, 46, measure);
    expect(highest.season).toBe(1);
    expect(findSunDirection(highest, 46).height).toBeCloseTo(67.4, 0);
    const lowest = findNearestSunPlace({ azimuth: 180, height: 5 }, 46, measure);
    expect(findSunDirection(lowest, 46).height).toBeCloseTo(20.6, 0);
  });
});
