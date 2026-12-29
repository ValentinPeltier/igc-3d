import { describe, expect, it } from 'vitest';
import { createCloudNoise, NOISE_SIZE } from '../src/sky/cloudNoise';

describe('createCloudNoise', () => {
  const pixels = createCloudNoise();

  it('covers the asked share of the sky', () => {
    for (const channel of [0, 1, 2]) {
      let above = 0;
      for (let i = channel; i < pixels.length; i += 4) {
        above += pixels[i]! > 255 * 0.7 ? 1 : 0;
      }
      expect(above / (NOISE_SIZE * NOISE_SIZE)).toBeCloseTo(0.3, 1);
    }
  });

  it('repeats without a visible edge', () => {
    for (let row = 0; row < NOISE_SIZE; row += 7) {
      const at = (column: number) => pixels[(row * NOISE_SIZE + column) * 4]!;
      expect(Math.abs(at(0) - at(NOISE_SIZE - 1))).toBeLessThan(80);
    }
  });
});
