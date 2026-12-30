import { VIDEO_PANELS_ROOM_PX, VIDEO_RATIOS } from '../config';

/** In pairs, which the window of the video shows one above the other. */
export const VIDEO_FORMATS = ['screen', 'square', 'wide', 'tall', 'classic', 'portrait'] as const;
export type VideoFormat = (typeof VIDEO_FORMATS)[number];

export interface Size {
  width: number;
  height: number;
}

/** Size of the video in a format that does not follow the screen. */
export function findFormatSize(format: keyof typeof VIDEO_RATIOS, shortSide: number): Size {
  const ratio = VIDEO_RATIOS[format];
  const long = 2 * Math.round((shortSide * Math.max(ratio, 1 / ratio)) / 2);
  return ratio < 1 ? { width: shortSide, height: long } : { width: long, height: shortSide };
}

/** The largest rectangle of a format in the middle of an area. */
export function findFrame(format: keyof typeof VIDEO_RATIOS, area: Size): Size & { left: number; top: number } {
  const ratio = VIDEO_RATIOS[format];
  const width = Math.round(Math.min(area.width, area.height * ratio));
  const height = Math.round(width / ratio);
  return { left: Math.round((area.width - width) / 2), top: Math.round((area.height - height) / 2), width, height };
}

/** Size of the panels over a frame, from 1 in a frame large enough for them. */
export function findPanelScale({ width, height }: Size): number {
  return Math.min(width / VIDEO_PANELS_ROOM_PX.width, height / VIDEO_PANELS_ROOM_PX.height, 1);
}

/** Size of the video of a map: not too large, and even, as video encoders require. */
export function findVideoSize(
  width: number,
  height: number,
  maxSize: number,
): { width: number; height: number } {
  const scale = Math.min(maxSize / Math.max(width, height), 1);
  const even = (value: number) => Math.max(2 * Math.round((value * scale) / 2), 2);
  return { width: even(width), height: even(height) };
}

/** Name of the file, with the local time of the recording. */
export function findVideoName(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  const time = `${two(date.getHours())}${two(date.getMinutes())}${two(date.getSeconds())}`;
  return `igc-3d-${day}-${time}.mp4`;
}
