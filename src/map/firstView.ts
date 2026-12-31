import type { Viewer } from 'cesium';
import { LOADER_DETAIL_FACTOR } from '../config';

/**
 * Resolves once the whole first view is there in a coarse version, and tells its progress until then. The map
 * then goes on to its usual detail.
 */
export function waitForFirstView(viewer: Viewer, report: (share: number) => void): Promise<void> {
  const { globe, postRender } = viewer.scene;
  let mostQueued = 0;
  const usualError = globe.maximumScreenSpaceError;
  const coarseError = usualError * LOADER_DETAIL_FACTOR;
  globe.maximumScreenSpaceError = coarseError;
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
        // Unless the view has changed meanwhile, with a detail of its own.
        if (globe.maximumScreenSpaceError === coarseError) {
          globe.maximumScreenSpaceError = usualError;
          // Nothing else may ask for a new picture, behind a paraglider that flies on its own canvas.
          viewer.scene.requestRender();
        }
        report(1);
        resolve();
      }
    });
  });
}
