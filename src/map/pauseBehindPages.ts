import type { Viewer } from 'cesium';

/**
 * Stops drawing the map while a page covers it: on a phone, it would make the scroll of the page
 * jerky. The flight waits, and goes on from the same moment.
 */
export function pauseBehindPages(viewer: Viewer): void {
  const observer = new MutationObserver(() => {
    const isCovered = document.querySelector('dialog.page[open]') !== null;
    if (isCovered !== viewer.useDefaultRenderLoop) {
      return;
    }
    if (!isCovered) {
      forgetPause(viewer);
    }
    viewer.useDefaultRenderLoop = !isCovered;
  });
  observer.observe(document.body, { subtree: true, attributeFilter: ['open'] });
}

/** The clock of Cesium would otherwise jump ahead by the whole time of the pause. */
function forgetPause({ clock }: Viewer): void {
  const { shouldAnimate } = clock;
  clock.shouldAnimate = false;
  clock.tick();
  clock.shouldAnimate = shouldAnimate;
}
