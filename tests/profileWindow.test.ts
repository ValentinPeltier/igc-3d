import { describe, expect, it } from 'vitest';
import { panWindow, revealTime, zoomWindow } from '../src/ui/profileWindow';

const WHOLE = { start: 0, end: 1000 };

describe('profile window', () => {
  it('zooms around the pointer', () => {
    expect(zoomWindow(WHOLE, 2, 0.5, 1000)).toEqual({ start: 250, end: 750 });
    expect(zoomWindow(WHOLE, 4, 1, 1000)).toEqual({ start: 750, end: 1000 });
  });

  it('stays between the shortest span and the whole flight', () => {
    expect(zoomWindow(WHOLE, 1000, 0, 1000)).toEqual({ start: 0, end: 30 });
    expect(zoomWindow({ start: 700, end: 900 }, 0.01, 0.5, 1000)).toEqual(WHOLE);
    expect(zoomWindow({ start: 0, end: 10 }, 5, 0.5, 10)).toEqual({ start: 0, end: 10 });
  });

  it('does not go past the ends of the flight', () => {
    expect(panWindow({ start: 100, end: 300 }, -1, 1000)).toEqual({ start: 0, end: 200 });
    expect(panWindow({ start: 700, end: 900 }, 5, 1000)).toEqual({ start: 800, end: 1000 });
  });

  it('only moves for a moment outside', () => {
    const window = { start: 100, end: 300 };
    expect(revealTime(window, 200, 1000)).toBe(window);
    expect(revealTime(window, 310, 1000)).toEqual({ start: 290, end: 490 });
  });
});
