import type { Viewer } from 'cesium';
import { WINDOWED_PAGES_QUERY } from '../ui/page';

/**
 * Stops drawing the map while a page covers it: on a phone, it would make the scroll of the page
 * jerky. The flight waits, and goes on from the same moment. Around the window of a computer, the map
 * stays live, to show what the settings change.
 */
export function pauseBehindPages(viewer: Viewer): void {
  const windowed = window.matchMedia(WINDOWED_PAGES_QUERY);
  const update = () => {
    const isCovered = !windowed.matches && document.querySelector('dialog.page[open]') !== null;
    if (isCovered !== viewer.useDefaultRenderLoop) {
      return;
    }
    if (!isCovered) {
      forgetPause(viewer);
    }
    viewer.useDefaultRenderLoop = !isCovered;
  };
  new MutationObserver(update).observe(document.body, { subtree: true, attributeFilter: ['open'] });
  // The window can be resized while a page is open.
  windowed.addEventListener('change', update);
}

/** The clock of Cesium would otherwise jump ahead by the whole time of the pause. */
function forgetPause({ clock }: Viewer): void {
  const { shouldAnimate } = clock;
  clock.shouldAnimate = false;
  clock.tick();
  clock.shouldAnimate = shouldAnimate;
}
