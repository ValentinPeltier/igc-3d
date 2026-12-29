import { PHOTO_COLOR_COUNT, PHOTO_COLOR_MIN_DISTANCE } from '../config';

const CHANNELS = 4;
/** Pixels that share their 3 highest bits in each channel are counted together. */
const DROPPED_BITS = 5;
const MIN_ALPHA = 128;
/** Weight of the pixels of the corners. The centre, where the subject usually is, weighs 1. */
const CORNER_WEIGHT = 0.1;

interface Group {
  weight: number;
  sum: [number, number, number];
}

/** Finds the main colors of an image, from the most to the least present, as #rrggbb. */
export function findDominantColors({ data, width, height }: ImageData): string[] {
  const groups = [...groupPixels(data, width, height).values()].sort((a, b) => b.weight - a.weight);
  const merged: Group[] = [];
  for (const group of groups) {
    const similar = merged.find((other) => measureDistance(other, group) < PHOTO_COLOR_MIN_DISTANCE);
    if (similar) {
      addToGroup(similar, group.weight, group.sum);
    } else {
      merged.push(group);
    }
  }
  return merged
    .sort((a, b) => b.weight - a.weight)
    .slice(0, PHOTO_COLOR_COUNT)
    .map((group) => formatColor(findMean(group)));
}

/** Averages the pixels of an image, to hide the noise of a photo. Returns #rrggbb. */
export function averageColor({ data }: ImageData): string {
  const total: Group = { weight: 0, sum: [0, 0, 0] };
  for (let i = 0; i < data.length; i += CHANNELS) {
    addToGroup(total, 1, [data[i]!, data[i + 1]!, data[i + 2]!]);
  }
  return formatColor(findMean(total));
}

function groupPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
): Map<number, Group> {
  const groups = new Map<number, Group>();
  for (let i = 0; i < data.length; i += CHANNELS) {
    const [r, g, b, alpha] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!];
    if (alpha < MIN_ALPHA) {
      continue;
    }
    const pixel = i / CHANNELS;
    const weight = weighPosition((pixel % width) / width, Math.floor(pixel / width) / height);
    const key = ((r >> DROPPED_BITS) << 6) | ((g >> DROPPED_BITS) << 3) | (b >> DROPPED_BITS);
    const group = groups.get(key) ?? { weight: 0, sum: [0, 0, 0] };
    addToGroup(group, weight, [r * weight, g * weight, b * weight]);
    groups.set(key, group);
  }
  return groups;
}

function weighPosition(x: number, y: number): number {
  const distance = Math.hypot(x - 0.5, y - 0.5) / Math.SQRT1_2;
  return 1 - (1 - CORNER_WEIGHT) * distance;
}

function addToGroup(group: Group, weight: number, sum: Group['sum']): void {
  group.weight += weight;
  group.sum = [group.sum[0] + sum[0], group.sum[1] + sum[1], group.sum[2] + sum[2]];
}

function findMean({ weight, sum }: Group): Group['sum'] {
  return [sum[0] / weight, sum[1] / weight, sum[2] / weight];
}

function measureDistance(a: Group, b: Group): number {
  const [first, second] = [findMean(a), findMean(b)];
  return Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);
}

function formatColor(color: Group['sum']): string {
  return `#${color.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}
