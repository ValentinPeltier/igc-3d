import { VIDEO_MAX_SIZE_PX } from '../config';

/** MP4 first, which more apps can read. */
const TYPES = [
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

/** Returns the best type that the browser can record, or null when there is none. */
export function findVideoType(isSupported: (type: string) => boolean): string | null {
  return TYPES.find(isSupported) ?? null;
}

/** Size of the video of a map: not too large, and even, as video encoders require. */
export function findVideoSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(VIDEO_MAX_SIZE_PX / Math.max(width, height), 1);
  const even = (value: number) => Math.max(2 * Math.round((value * scale) / 2), 2);
  return { width: even(width), height: even(height) };
}

/** Name of the file, with the local time of the recording. */
export function findVideoName(date: Date, type: string): string {
  const two = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  const time = `${two(date.getHours())}${two(date.getMinutes())}${two(date.getSeconds())}`;
  return `igc-3d-${day}-${time}.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`;
}
