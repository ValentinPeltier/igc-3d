import { FULLSCREEN_HINT_DURATION_S } from '../config';
import { t } from '../i18n';
import { createElement } from './dom';
import { onDoubleTap } from './doubleTap';

/** Prepares the mode without controls, and returns the function that starts it. */
export function createFullscreenMode(parent: HTMLElement, map: HTMLElement): () => void {
  const hint = createElement('p', 'fullscreen-hint');
  hint.setAttribute('role', 'status');
  let hintTimeout: ReturnType<typeof setTimeout> | undefined;

  const isFullscreen = () => document.body.classList.contains('fullscreen-mode');

  const exit = () => {
    if (!isFullscreen()) {
      return;
    }
    document.body.classList.remove('fullscreen-mode');
    clearTimeout(hintTimeout);
    hint.remove();
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    }
  };

  onDoubleTap(map, exit);
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      exit();
    }
  });

  return () => {
    document.body.classList.add('fullscreen-mode');
    hint.textContent = t('fullscreen.exitHint');
    parent.append(hint);
    hintTimeout = setTimeout(() => hint.remove(), FULLSCREEN_HINT_DURATION_S * 1000);
    // The iPhone has no fullscreen for pages: the mode works without it.
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
}
