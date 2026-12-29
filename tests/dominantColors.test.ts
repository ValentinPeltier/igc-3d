import { describe, expect, it } from 'vitest';
import { averageColor, findDominantColors } from '../src/ui/dominantColors';

type Rgb = [number, number, number];

function paint(size: number, colorAt: (x: number, y: number) => Rgb, alpha = 255): ImageData {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    data.set([...colorAt(i % size, Math.floor(i / size)), alpha], i * 4);
  }
  return { data, width: size, height: size, colorSpace: 'srgb' } as ImageData;
}

describe('findDominantColors', () => {
  it('sorts the colors by presence and merges the shades', () => {
    const image = paint(20, (x) => (x < 8 ? [20, 40, 200] : x < 14 ? [30, 50, 215] : [200, 30, 30]));
    const colors = findDominantColors(image);
    expect(colors).toHaveLength(2);
    expect(colors[0]).toMatch(/^#1[4-9a-e][23].[cd].$/);
    expect(colors[1]).toBe('#c81e1e');
  });

  it('prefers the subject in the middle to the background', () => {
    const isMiddle = (value: number) => value >= 3 && value < 17;
    const image = paint(20, (x, y) => (isMiddle(x) && isMiddle(y) ? [0, 0, 255] : [0, 255, 0]));
    expect(findDominantColors(image)).toEqual(['#0000ff', '#00ff00']);
  });

  it('ignores the transparent pixels', () => {
    expect(findDominantColors(paint(4, () => [1, 2, 3], 0))).toEqual([]);
  });
});

describe('averageColor', () => {
  it('averages the pixels', () => {
    expect(averageColor(paint(2, (x) => [x * 100, 0, 255]))).toBe('#3200ff');
  });
});
