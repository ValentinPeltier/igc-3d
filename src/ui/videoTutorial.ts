import { t } from '../i18n';
import { hideVideoTutorial, isVideoTutorialHidden } from '../video/videoTutorial';
import { createElement } from './dom';
import { addConfirmation, createPopup, showPopup } from './popup';

/**
 * Explains what a video records, unless the user asked not to see it again, then goes on with `next`.
 * Closing it in any way goes on: nothing is recorded before the next window says so.
 */
export function openVideoTutorial(next: () => void): void {
  if (isVideoTutorialHidden(localStorage)) {
    next();
    return;
  }
  const popup = createPopup(t('video.tutorial.title'), t('common.close'));
  popup.dialog.append(
    createElement('p', 'popup-text', t('video.tutorial.recorded')),
    createElement('p', 'popup-text', t('video.tutorial.moves')),
    createElement('p', 'popup-text', t('video.tutorial.stop')),
  );
  addConfirmation(popup, t('video.tutorial.hide'), () => hideVideoTutorial(localStorage));
  popup.dialog.addEventListener('close', next);
  showPopup(popup);
}
