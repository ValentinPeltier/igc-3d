import { describe, expect, it } from 'vitest';
import { updateFollowDistance } from '../src/camera/freeZoom';

describe('updateFollowDistance', () => {
  it('keeps the distance seen when the camera only zoomed', () => {
    expect(updateFollowDistance(400, 400, 550)).toBe(550);
    expect(updateFollowDistance(400, 400, 100)).toBe(100);
  });

  it('does not take the distance of a paraglider that flew away', () => {
    expect(updateFollowDistance(400, 10_000, 9_000)).toBe(400);
    expect(updateFollowDistance(400, 10_000, 11_000)).toBe(440);
  });

  it('takes the distance seen when the camera comes back close to the paraglider', () => {
    expect(updateFollowDistance(400, 10_000, 300)).toBe(300);
    expect(updateFollowDistance(400, 100, 200)).toBe(400);
  });
});
