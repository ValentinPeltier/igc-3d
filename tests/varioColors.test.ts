import { describe, expect, it } from 'vitest';
import { type Rgb, varioColor } from '../src/map/varioColors';

function expectColor(color: Rgb, [r, g, b]: [number, number, number]): void {
  expect(color.r * 255).toBeCloseTo(r, 6);
  expect(color.g * 255).toBeCloseTo(g, 6);
  expect(color.b * 255).toBeCloseTo(b, 6);
}

describe('varioColor', () => {
  it.each([-6, -4])('returns dark blue at %d m/s', (speed) => {
    expectColor(varioColor(speed), [0x1e, 0x3a, 0x8a]);
  });

  it('returns white at 0 m/s', () => {
    expectColor(varioColor(0), [255, 255, 255]);
  });

  it.each([4, 7])('returns red at %d m/s', (speed) => {
    expectColor(varioColor(speed), [0xdc, 0x26, 0x26]);
  });

  it('blends white and orange halfway at 1 m/s', () => {
    expectColor(varioColor(1), [(255 + 0xf9) / 2, (255 + 0x73) / 2, (255 + 0x16) / 2]);
  });
});
