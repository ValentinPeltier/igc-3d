import { t } from '../i18n';
import { createElement } from './dom';
import { createPopup, showPopup } from './popup';

/** Tells that the video is finished, and where it went. */
export function showVideoSaved(): void {
  const popup = createPopup(t('video.saved.title'), t('common.close'));
  popup.dialog.append(createElement('p', 'popup-text', t('video.saved.text')));
  showPopup(popup);
}
