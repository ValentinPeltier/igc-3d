import { describe, expect, it } from 'vitest';
import { fromHex, readHex, toHex } from '../src/ui/hsv';

describe('hsv', () => {
  it.each(['#000000', '#ffffff', '#ff0000', '#facc15', '#1f2937', '#2563eb', '#c81e8a', '#22c55e'])(
    'converts %s both ways',
    (hex) => {
      expect(toHex(fromHex(hex))).toBe(hex);
    },
  );

  it('places a color on the map', () => {
    expect(fromHex('#00ff00')).toEqual({ hue: 120, saturation: 1, brightness: 1 });
    expect(toHex({ hue: 360, saturation: 1, brightness: 1 })).toBe('#ff0000');
  });

  it('reads the typed colors', () => {
    expect(readHex(' FACC15 ')).toBe('#facc15');
    expect(readHex('#12345')).toBeNull();
  });
});
