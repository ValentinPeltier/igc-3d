import { describe, expect, it } from 'vitest';
import { findVideoName, findVideoSize, findVideoType } from '../src/video/videoFormat';

describe('video format', () => {
  it('chooses MP4 when the browser can record it', () => {
    expect(findVideoType(() => true)).toBe('video/mp4;codecs=avc1');
    expect(findVideoType((type) => type === 'video/webm')).toBe('video/webm');
    expect(findVideoType(() => false)).toBeNull();
  });

  it('keeps the proportions of the map, with even sizes', () => {
    expect(findVideoSize(781, 1601)).toEqual({ width: 782, height: 1602 });
    expect(findVideoSize(3840, 2160)).toEqual({ width: 1920, height: 1080 });
  });

  it('names the file after the time', () => {
    expect(findVideoName(new Date(2026, 7, 21, 9, 5, 3), 'video/webm')).toBe(
      'igc-3d-2026-08-21-090503.webm',
    );
  });
});
