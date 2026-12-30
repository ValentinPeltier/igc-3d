import { describe, expect, it } from 'vitest';
import { findVideoName, findVideoSize } from '../src/video/videoFormat';

describe('video format', () => {
  it('keeps the proportions of the map, with even sizes', () => {
    expect(findVideoSize(781, 1601, 1920)).toEqual({ width: 782, height: 1602 });
    expect(findVideoSize(3840, 2160, 1920)).toEqual({ width: 1920, height: 1080 });
  });

  it('names the file after the time', () => {
    expect(findVideoName(new Date(2026, 7, 21, 9, 5, 3))).toBe(
      'igc-3d-2026-08-21-090503.mp4',
    );
  });
});
