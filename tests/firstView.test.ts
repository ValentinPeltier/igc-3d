import { Event, type Viewer } from 'cesium';
import { describe, expect, it, vi } from 'vitest';
import { LOADER_DETAIL_FACTOR } from '../src/config';
import { waitForFirstView } from '../src/map/firstView';

function createMap() {
  const globe = { maximumScreenSpaceError: 4, tilesLoaded: false, tileLoadProgressEvent: new Event() };
  const scene = { globe, postRender: new Event(), requestRender: vi.fn() };
  return { viewer: { scene } as unknown as Viewer, globe, scene };
}

describe('waitForFirstView', () => {
  it('waits for a coarse view, then asks for the usual detail', async () => {
    const { viewer, globe, scene } = createMap();
    const ready = waitForFirstView(viewer, () => {});
    expect(globe.maximumScreenSpaceError).toBe(4 * LOADER_DETAIL_FACTOR);
    globe.tilesLoaded = true;
    scene.postRender.raiseEvent();
    await ready;
    expect(globe.maximumScreenSpaceError).toBe(4);
    expect(scene.requestRender).toHaveBeenCalled();
  });

  it('leaves the detail that another view asked for meanwhile', async () => {
    const { viewer, globe, scene } = createMap();
    const ready = waitForFirstView(viewer, () => {});
    globe.maximumScreenSpaceError = 2;
    globe.tilesLoaded = true;
    scene.postRender.raiseEvent();
    await ready;
    expect(globe.maximumScreenSpaceError).toBe(2);
  });
});
