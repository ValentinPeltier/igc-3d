import type { Weather } from './weather';

export type Rgb = readonly [red: number, green: number, blue: number];

/** Light of the map and of the clouds, for one height of the sun. */
export interface Lighting {
  /** At night, a soft light from above replaces the sun, so that the relief stays readable. */
  isNight: boolean;
  /** Strength of the light on the slopes that face it, and everywhere. */
  direct: number;
  ambient: number;
  color: Rgb;
  /** Sides of the clouds in the sun and in the shade, and distant air. */
  cloudLight: Rgb;
  cloudShade: Rgb;
  haze: Rgb;
  /** Brightness of the haze over the distant ground. */
  hazeBrightness: number;
}

const WHITE: Rgb = [1, 1, 1];
const LOW_SUN: Rgb = [1, 0.82, 0.63];
const NIGHT_LIGHT: Rgb = [0.62, 0.74, 1];

/** Computes the light when the sun is this high above the horizon, in degrees, below 0 at night. */
export function computeLighting(sunHeightDeg: number, weather: Weather | null): Lighting {
  const isNight = sunHeightDeg < -7;
  const day = smoothstep(-9, 4, sunHeightDeg);
  const lowSun = 1 - smoothstep(2, 22, sunHeightDeg);
  // Thick clouds hide the sun: the light then comes from the whole sky, and is white.
  const veil = weather
    ? Math.max(smoothstep(0.55, 1, weather.low), 0.8 * smoothstep(0.6, 1, weather.middle))
    : 0;
  const sun = smoothstep(-1, 7, sunHeightDeg) * (1 - 0.85 * veil);
  const moon = 0.4 * smoothstep(7, 11, -sunHeightDeg);
  const warmth = lowSun * (1 - veil);

  const dayColor = mix(WHITE, LOW_SUN, warmth);
  const shade = mix([0.6, 0.66, 0.75], [0.5, 0.54, 0.6], veil);
  return {
    isNight,
    direct: isNight ? moon : 0.65 * sun,
    ambient: 0.32 + day * (0.26 + 0.22 * veil),
    color: mix(NIGHT_LIGHT, dayColor, day),
    cloudLight: mix([0.13, 0.15, 0.21], mix([1, 1, 1], [1, 0.72, 0.52], warmth), day),
    cloudShade: mix([0.05, 0.06, 0.1], mix(shade, [0.5, 0.44, 0.5], warmth), day),
    haze: mix([0.04, 0.05, 0.09], mix([0.76, 0.84, 0.92], [0.93, 0.74, 0.62], warmth), day),
    hazeBrightness: 0.06 + 0.7 * day,
  };
}

function smoothstep(from: number, to: number, value: number): number {
  const share = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return share * share * (3 - 2 * share);
}

function mix(from: Rgb, to: Rgb, share: number): Rgb {
  const at = (i: 0 | 1 | 2) => from[i] + (to[i] - from[i]) * share;
  return [at(0), at(1), at(2)];
}
