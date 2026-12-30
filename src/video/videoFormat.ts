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
