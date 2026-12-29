import { RECORDING_HINT_DURATION_S } from '../config';
import { t } from '../i18n';
import { createElement } from './dom';
import { onDoubleTap } from './doubleTap';

/** Prepares the mode without controls, and returns the function that starts it. */
export function createRecordingMode(parent: HTMLElement, map: HTMLElement): () => void {
  const hint = createElement('p', 'recording-hint', t('recording.exitHint'));
  hint.setAttribute('role', 'status');
  let hintTimeout: ReturnType<typeof setTimeout> | undefined;

  const isRecording = () => document.body.classList.contains('recording-mode');

  const exit = () => {
    if (!isRecording()) {
      return;
    }
    document.body.classList.remove('recording-mode');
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
    document.body.classList.add('recording-mode');
    parent.append(hint);
    hintTimeout = setTimeout(() => hint.remove(), RECORDING_HINT_DURATION_S * 1000);
    // The iPhone has no fullscreen for pages: the mode works without it.
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
}
