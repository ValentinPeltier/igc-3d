import { describe, expect, it } from 'vitest';
import {
  findFormatSize,
  findFrame,
  findPanelScale,
  findVideoName,
  findVideoSize,
} from '../src/video/videoFormat';

describe('video format', () => {
  it('keeps the proportions of the map, with even sizes', () => {
    expect(findVideoSize(781, 1601, 1920)).toEqual({ width: 782, height: 1602 });
    expect(findVideoSize(3840, 2160, 1920)).toEqual({ width: 1920, height: 1080 });
  });

  it('gives the standard sizes of the other formats', () => {
    expect(findFormatSize('tall', 1080)).toEqual({ width: 1080, height: 1920 });
    expect(findFormatSize('portrait', 1080)).toEqual({ width: 1080, height: 1440 });
    expect(findFormatSize('square', 720)).toEqual({ width: 720, height: 720 });
    expect(findFormatSize('classic', 1080)).toEqual({ width: 1440, height: 1080 });
    expect(findFormatSize('wide', 720)).toEqual({ width: 1280, height: 720 });
  });

  it('centres the largest frame of the format in the room', () => {
    expect(findFrame('wide', { width: 390, height: 660 })).toEqual({ left: 0, top: 221, width: 390, height: 219 });
    expect(findFrame('tall', { width: 1280, height: 640 })).toEqual({ left: 460, top: 0, width: 360, height: 640 });
  });

  it('draws the panels smaller over a small frame only', () => {
    expect(findPanelScale({ width: 800, height: 700 })).toBe(1);
    expect(findPanelScale({ width: 390, height: 219 })).toBeCloseTo(0.438);
  });

  it('names the file after the time', () => {
    expect(findVideoName(new Date(2026, 7, 21, 9, 5, 3))).toBe(
      'igc-3d-2026-08-21-090503.mp4',
    );
  });
});
