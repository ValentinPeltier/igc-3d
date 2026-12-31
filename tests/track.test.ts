import { Cartesian3, type Primitive, type Viewer } from 'cesium';
import { afterAll, describe, expect, it, vi } from 'vitest';
import type { Flight } from '../src/igc/types';
import { Track, TRACK_MODES, type TrackMode } from '../src/map/track';

// CesiumJS compares the values of a material with these classes, which only browsers have.
for (const name of ['HTMLCanvasElement', 'HTMLImageElement', 'ImageBitmap', 'OffscreenCanvas']) {
  vi.stubGlobal(name, class {});
}
afterAll(() => vi.unstubAllGlobals());

const FLIGHT: Flight = {
  points: [0, 1, 2].map((second) => ({
    timeMs: second * 1000,
    latitude: 45.8 + second / 10_000,
    longitude: 6.2,
    altitude: 1000,
    verticalSpeed: 0,
    groundSpeed: 10,
  })),
  startMs: 0,
  endMs: 2000,
  hasDate: true,
  details: {},
  altitudeSource: 'gps',
  warnings: [],
};
const PILOT = Cartesian3.fromDegrees(6.2, 45.8, 1000);
const DIRECTION = new Cartesian3(1, 0, 0);

/** Draws a track in a map without graphics, 100 seconds after the start. */
function drawTrack(mode: TrackMode) {
  const primitives: Primitive[] = [];
  const viewer = { scene: { primitives: { add: (primitive: Primitive) => primitives.push(primitive) } } };
  const track = new Track(viewer as unknown as Viewer, mode, 0);
  track.draw(FLIGHT, 0);
  track.setElapsedSeconds(100);
  track.setPilot(PILOT, DIRECTION);
  const [primitive] = primitives;
  return { track, primitive: primitive!, uniforms: primitive!.appearance.material.uniforms };
}

describe('Track', () => {
  it('draws the flown part up to the pilot', () => {
    const { primitive, uniforms } = drawTrack('flown');
    expect(primitive.show).toBe(true);
    expect(uniforms.visibleSeconds).toBe(100);
    expect(uniforms.flightDirection).toEqual(DIRECTION);
  });

  it('draws all of it, also ahead of the pilot', () => {
    const { uniforms } = drawTrack('full');
    expect(uniforms.visibleSeconds).toBeGreaterThan(86_400);
    expect(uniforms.flightDirection).toEqual(Cartesian3.ZERO);
  });

  it('hides it in every view', () => {
    const { track, primitive } = drawTrack('hidden');
    expect(primitive.show).toBe(false);
    track.setPilotView(true);
    expect(primitive.show).toBe(false);
    track.setMode('flown');
    expect(primitive.show).toBe(true);
  });

  it.each(['flown', 'full'] as const)('stops behind the pilot in the pilot view: %s', (mode) => {
    const { track, uniforms } = drawTrack(mode);
    track.setPilotView(true);
    track.setPilot(PILOT, DIRECTION);
    expect(uniforms.visibleSeconds).toBe(99);
    expect(uniforms.flightDirection).toEqual(DIRECTION);
  });

  it('only cuts the few seconds around the pilot, so that the older turns stay whole', () => {
    const { uniforms } = drawTrack('flown');
    expect(uniforms.currentSeconds).toBe(100);
    expect(uniforms.tipSeconds).toBe(5);
  });

  it('lets the landscape show through, as asked', () => {
    const { track, uniforms } = drawTrack('flown');
    expect(uniforms.opacity).toBe(1);
    track.setTransparency(75);
    expect(uniforms.opacity).toBe(0.25);
  });

  it('offers three modes', () => {
    expect(TRACK_MODES).toEqual(['flown', 'full', 'hidden']);
  });
});
