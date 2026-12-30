import { describe, expect, it } from 'vitest';
import { Sharpness } from '../src/map/sharpness';

/** Draws frames whose time depends on the sharpness, and returns the scales used. */
function draw(sharpness: Sharpness, count: number, findFrameMs: (scale: number) => number): number[] {
  return Array.from({ length: count }, () => {
    sharpness.addFrame(findFrameMs(sharpness.scale));
    return sharpness.scale;
  });
}

describe('Sharpness', () => {
  it('stays full on a fast device', () => {
    const sharpness = new Sharpness(2);
    expect(new Set(draw(sharpness, 2000, () => 16.7))).toEqual(new Set([2]));
  });

  it('goes down until the frames are fast enough', () => {
    const sharpness = new Sharpness(2);
    draw(sharpness, 500, (scale) => 12 * scale ** 2);
    expect(sharpness.scale).toBeLessThan(1.5);
    expect(12 * sharpness.scale ** 2).toBeLessThan(25);
  });

  it('never goes under half of the full sharpness', () => {
    const sharpness = new Sharpness(2);
    draw(sharpness, 3000, (scale) => 100 * scale ** 2);
    expect(sharpness.scale).toBe(1);
  });

  it('stays full when fewer pixels are no faster', () => {
    const sharpness = new Sharpness(2);
    const scales = draw(sharpness, 1200, () => 60);
    expect(sharpness.scale).toBe(2);
    expect(scales.filter((scale) => scale < 2).length).toBeLessThan(100);
  });

  it('comes back when the device is fast again, without hesitating for ever', () => {
    const sharpness = new Sharpness(2);
    draw(sharpness, 1000, (scale) => 20 * scale);
    expect(sharpness.scale).toBeLessThan(2);
    draw(sharpness, 3000, () => 10);
    expect(sharpness.scale).toBe(2);

    const hesitating = new Sharpness(2);
    const scales = draw(hesitating, 20_000, (scale) => (scale > 1.5 ? 33 : 16.7));
    const changes = scales.filter((scale, index) => index > 0 && scale !== scales[index - 1]);
    expect(changes.length).toBeLessThan(20);
  });

  it('goes on when one step is too small for the pace of the screen', () => {
    const sharpness = new Sharpness(2);
    draw(sharpness, 500, (scale) => (scale > 1.2 ? 33.3 : 16.7));
    expect(sharpness.scale).toBeLessThan(1.2);
  });

  it('ignores the pauses of the browser', () => {
    const sharpness = new Sharpness(2);
    draw(sharpness, 200, () => 5000);
    expect(sharpness.scale).toBe(2);
  });
});
