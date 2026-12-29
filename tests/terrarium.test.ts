import { describe, expect, it } from 'vitest';
import {
  decodeHeights,
  findSourceArea,
  findSourceLevel,
  sampleHeights,
  SOURCE_SIZE,
} from '../src/map/terrarium';

describe('terrarium', () => {
  it('decodes the heights', () => {
    const pixels = new Uint8ClampedArray([128, 0, 0, 255, 146, 198, 128, 255, 127, 246, 0, 255]);
    expect([...decodeHeights(pixels)]).toEqual([0, 4806.5, -10]);
  });

  it('uses coarser images for distant tiles', () => {
    expect([0, 13, 14, 15, 17].map(findSourceLevel)).toEqual([0, 9, 10, 12, 14]);
  });

  it('finds the part of the image that covers a tile', () => {
    expect(findSourceArea(13, 6, 5, 2, 64)).toEqual({
      level: 2,
      x: 1,
      y: 0,
      left: 320,
      top: 384,
      step: 1,
    });
  });

  it('gives neighbouring tiles the same heights along their common edge', () => {
    const slope = Float32Array.from({ length: SOURCE_SIZE ** 2 }, (_, i) => (i % SOURCE_SIZE) * 3);
    const [left, right] = [0, 1].map((x) =>
      sampleHeights(slope, findSourceArea(x, 0, 4, 1, 4), 4),
    );
    expect(left![4]).toBe(right![0]);
    expect(right![0]).toBeCloseTo((64 - 0.5) * 3, 3);
  });
});
