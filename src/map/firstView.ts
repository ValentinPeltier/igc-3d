import type { Viewer } from 'cesium';

/** Resolves once the map has all the tiles of what it shows, and tells its progress until then. */
export function waitForFirstView(viewer: Viewer, report: (share: number) => void): Promise<void> {
  const { globe, postRender } = viewer.scene;
  let mostQueued = 0;
  return new Promise((resolve) => {
    const stopCounting = globe.tileLoadProgressEvent.addEventListener((queued: number) => {
      mostQueued = Math.max(mostQueued, queued);
      if (mostQueued > 0) {
        // Tiles often ask for finer ones: an empty queue is not the end yet.
        report(Math.min(1 - queued / mostQueued, 0.95));
      }
    });
    const stopWaiting = postRender.addEventListener(() => {
      if (globe.tilesLoaded) {
        stopCounting();
        stopWaiting();
        report(1);
        resolve();
      }
    });
  });
}
