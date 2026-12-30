import { describe, expect, it } from 'vitest';
import { limitMove } from '../src/ui/draggable';

const BOX = { left: 100, right: 500, top: 40, bottom: 700 };
const SCREEN: [number, number] = [1000, 800];

describe('a window that is dragged', () => {
  it('follows the pointer while it is wholly on the screen', () => {
    expect(limitMove([30, -20], BOX, SCREEN)).toEqual([30, -20]);
  });

  it('never leaves the screen', () => {
    expect(limitMove([-5000, -5000], BOX, SCREEN)).toEqual([-100, -40]);
    expect(limitMove([5000, 5000], BOX, SCREEN)).toEqual([500, 100]);
  });

  it('does not move along a side that it overflows', () => {
    expect(limitMove([50, 50], { left: -10, right: 1010, top: 40, bottom: 700 }, SCREEN)).toEqual([0, 50]);
  });
});
