import { t } from '../i18n';
import {
  readVideoChoices,
  storeVideoChoices,
  VIDEO_CHOICE_KEYS,
  type VideoChoices,
} from '../video/videoChoices';
import { createElement } from './dom';
import { addConfirmation, createPopup, showPopup } from './popup';

/** Asks what to show in the video, with the previous answer, before it starts. */
export function openRecordPopup(start: (choices: VideoChoices) => void): void {
  const popup = createPopup(t('controls.recordVideo'));
  const choices = readVideoChoices(localStorage);
  popup.dialog.append(createElement('p', 'popup-text', t('video.question')));
  for (const key of VIDEO_CHOICE_KEYS) {
    const field = createElement('label', 'settings-field');
    const input = createElement('input', 'settings-switch');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = choices[key];
    input.addEventListener('change', () => {
      choices[key] = input.checked;
    });
    field.append(createElement('span', 'settings-field-text', t(`video.${key}`)), input);
    popup.dialog.append(field);
  }
  addConfirmation(popup, t('video.start'), () => {
    storeVideoChoices(localStorage, choices);
    start(choices);
  });
  showPopup(popup);
}
