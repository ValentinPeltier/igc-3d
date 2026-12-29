import { VARIO_COLOR_STOPS } from '../config';

/** Color components between 0 and 1. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const STOPS = VARIO_COLOR_STOPS.map(({ speed, color }) => ({ speed, color: parseHexColor(color) }));

/** Returns the color of a vertical speed, blended between the two nearest stops. */
export function varioColor(verticalSpeed: number): Rgb {
  const upperIndex = STOPS.findIndex((stop) => verticalSpeed <= stop.speed);
  if (upperIndex === 0) {
    return STOPS[0]!.color;
  }
  if (upperIndex === -1) {
    return STOPS[STOPS.length - 1]!.color;
  }
  const lower = STOPS[upperIndex - 1]!;
  const upper = STOPS[upperIndex]!;
  const ratio = (verticalSpeed - lower.speed) / (upper.speed - lower.speed);
  const mix = (from: number, to: number) => from + (to - from) * ratio;
  return {
    r: mix(lower.color.r, upper.color.r),
    g: mix(lower.color.g, upper.color.g),
    b: mix(lower.color.b, upper.color.b),
  };
}

function parseHexColor(hex: string): Rgb {
  const component = (start: number) => Number.parseInt(hex.slice(start, start + 2), 16) / 255;
  return { r: component(1), g: component(3), b: component(5) };
}
