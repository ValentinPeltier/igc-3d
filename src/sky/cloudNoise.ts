/** Pixels on each side of the image. */
export const NOISE_SIZE = 512;

/**
 * Draws the shapes of the clouds, as an image that repeats without a visible edge.
 *
 * Red: cumulus, green: small details, blue: high clouds. Each value is a rank: a third of the pixels
 * is above two thirds. Keeping the pixels above 1 - cover therefore gives the right cover.
 */
export function createCloudNoise(): Uint8Array<ArrayBuffer> {
  const cumulus = createChannel((x, y) => {
    const groups = sumOctaves(x, y, 7, 2, 1);
    const heaps = 1 - findNearestPoint(x, y, 34, 2);
    const bumps = 1 - findNearestPoint(x, y, 78, 3);
    return groups * 0.9 + heaps * 0.75 + bumps * 0.28 + sumOctaves(x, y, 64, 3, 4) * 0.3;
  });
  const details = createChannel(
    (x, y) => sumOctaves(x, y, 16, 4, 5) + 0.5 * (1 - findNearestPoint(x, y, 28, 6)),
  );
  const veils = createChannel((x, y) => sumOctaves(x, y, 6, 6, 7));

  const pixels = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
  for (let i = 0; i < cumulus.length; i += 1) {
    pixels.set([cumulus[i]! * 255, details[i]! * 255, veils[i]! * 255, 255], i * 4);
  }
  return pixels;
}

/** Computes a value for each pixel, then replaces it with its rank, from 0 to 1. */
function createChannel(find: (x: number, y: number) => number): Float32Array {
  const values = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  for (let i = 0; i < values.length; i += 1) {
    values[i] = find((i % NOISE_SIZE) / NOISE_SIZE, Math.floor(i / NOISE_SIZE) / NOISE_SIZE);
  }
  const sorted = values.slice().sort();
  return values.map((value) => findRank(sorted, value) / sorted.length);
}

function findRank(sorted: Float32Array, value: number): number {
  let [low, high] = [0, sorted.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle]! < value) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

/** Adds smooth noises, each twice finer and twice weaker. x and y go from 0 to 1. */
function sumOctaves(x: number, y: number, cells: number, octaves: number, seed: number): number {
  let sum = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    const scale = 2 ** octave;
    sum += smoothNoise(x * cells * scale, y * cells * scale, cells * scale, seed + octave) / scale;
  }
  return sum;
}

function smoothNoise(x: number, y: number, period: number, seed: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [toRight, toBottom] = [ease(x - left), ease(y - top)];
  const at = (column: number, row: number) => random(column % period, row % period, seed);
  const above = at(left, top) * (1 - toRight) + at(left + 1, top) * toRight;
  const below = at(left, top + 1) * (1 - toRight) + at(left + 1, top + 1) * toRight;
  return above * (1 - toBottom) + below * toBottom;
}

/** Distance to the nearest point of an irregular grid, in cells, 1 at most. */
function findNearestPoint(x: number, y: number, cells: number, seed: number): number {
  const [cx, cy] = [Math.floor(x * cells), Math.floor(y * cells)];
  let nearest = 1;
  for (let row = cy - 1; row <= cy + 1; row += 1) {
    for (let column = cx - 1; column <= cx + 1; column += 1) {
      const [wrappedX, wrappedY] = [(column + cells) % cells, (row + cells) % cells];
      const dx = column + random(wrappedX, wrappedY, seed) - x * cells;
      const dy = row + random(wrappedX, wrappedY, seed + 100) - y * cells;
      nearest = Math.min(nearest, Math.hypot(dx, dy));
    }
  }
  return nearest;
}

function ease(share: number): number {
  return share * share * (3 - 2 * share);
}

/** Same number from 0 to 1 each time, for the same arguments. */
function random(x: number, y: number, seed: number): number {
  let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1103515245);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}
