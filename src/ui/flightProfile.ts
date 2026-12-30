import { findPointIndex } from '../igc/findPointIndex';
import type { Flight } from '../igc/types';
import { varioColor } from '../map/varioColors';
import type { ProfileWindow } from './profileWindow';

/** Height of the lowest point of the flight, as a share of the drawing. */
const LOWEST_POINT_RATIO = 0.18;

/** Copies a drawing into another canvas of the same size on screen, which is faster than drawing it again. */
export function copyFlightProfile(from: HTMLCanvasElement, to: HTMLCanvasElement): void {
  if (from.width > 0 && from.height > 0) {
    to.width = from.width;
    to.height = from.height;
    to.getContext('2d')?.drawImage(from, 0, 0);
  }
}

/** Draws the altitude of a part of the flight over time, in the colors of the track. */
export function drawFlightProfile(
  canvas: HTMLCanvasElement,
  flight: Flight,
  { start, end }: ProfileWindow,
): void {
  const context = canvas.getContext('2d');
  const width = Math.round(canvas.clientWidth * window.devicePixelRatio);
  const height = Math.round(canvas.clientHeight * window.devicePixelRatio);
  if (!context || width === 0 || height === 0) {
    return;
  }
  canvas.width = width;
  canvas.height = height;
  paintFlightProfile(context, flight, { start, end }, width, height);
}

/** Paints the profile over a whole area of `width` by `height` pixels. */
export function paintFlightProfile(
  context: CanvasRenderingContext2D,
  flight: Flight,
  { start, end }: ProfileWindow,
  width: number,
  height: number,
): void {
  const altitudes = flight.points.map((point) => point.altitude);
  const lowest = altitudes.reduce((a, b) => Math.min(a, b));
  const range = altitudes.reduce((a, b) => Math.max(a, b)) - lowest || 1;
  for (let x = 0; x < width; x += 1) {
    const timeMs = flight.startMs + (start + (x / width) * (end - start)) * 1000;
    const point = flight.points[findPointIndex(flight.points, timeMs)]!;
    const ratio = (point.altitude - lowest) / range;
    const barHeight = height * (LOWEST_POINT_RATIO + (1 - LOWEST_POINT_RATIO) * ratio);
    const { r, g, b } = varioColor(point.verticalSpeed);
    context.fillStyle = `rgb(${r * 255} ${g * 255} ${b * 255})`;
    context.fillRect(x, height - barHeight, 1, barHeight);
  }
}
