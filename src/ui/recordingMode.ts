import { RECORDING_HINT_DURATION_S } from '../config';
import { t } from '../i18n';
import { createElement } from './dom';

const DOUBLE_TAP_MAX_DELAY_MS = 350;
const DOUBLE_TAP_MAX_DISTANCE_PX = 30;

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

/** Safari on iPhone does not reliably send dblclick on the map: taps are counted instead. */
function onDoubleTap(map: HTMLElement, action: () => void): void {
  let last: { timeMs: number; x: number; y: number } | null = null;
  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || !(event.target instanceof Node) || !map.contains(event.target)) {
      return;
    }
    const isDouble =
      last !== null &&
      event.timeStamp - last.timeMs < DOUBLE_TAP_MAX_DELAY_MS &&
      Math.hypot(event.clientX - last.x, event.clientY - last.y) < DOUBLE_TAP_MAX_DISTANCE_PX;
    last = isDouble ? null : { timeMs: event.timeStamp, x: event.clientX, y: event.clientY };
    if (isDouble) {
      action();
    }
  };
  // On the window, to see the event before the mouse smoothing holds it back.
  window.addEventListener('pointerdown', onPointerDown, { capture: true });
}
