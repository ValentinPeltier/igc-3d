import { t } from '../i18n';
import {
  readVideoChoices,
  storeVideoChoices,
  VIDEO_CHOICE_KEYS,
  type VideoChoices,
} from '../video/videoChoices';
import { VIDEO_FORMATS } from '../video/videoFormat';
import type { VideoPreview } from '../video/videoRecorder';
import { createChoiceField } from './choiceField';
import { createElement, setLabel } from './dom';
import { createIcon } from './icons';
import { addConfirmation, createPopup, showPopup } from './popup';

export interface RecordPopupActions {
  createPreview: (choices: Readonly<VideoChoices>) => VideoPreview;
  start: (choices: VideoChoices) => void;
  cancel: () => void;
}

/** Asks what to show in the video, with the previous answer and a preview, before it starts. */
export function openRecordPopup({ createPreview, start, cancel }: RecordPopupActions): void {
  const popup = createPopup(t('controls.recordVideo'));
  const choices = readVideoChoices(localStorage);
  const preview = createPreview(choices);
  preview.canvas.className = 'video-preview';
  preview.canvas.setAttribute('role', 'img');
  setLabel(preview.canvas, t('video.preview'));
  popup.dialog.classList.add('record-popup');
  // Its own box, which the style sheet puts beside the preview on a computer.
  const settings = createElement('div', 'record-settings');
  for (const key of VIDEO_CHOICE_KEYS) {
    const field = createElement('label', 'settings-field');
    const input = createElement('input', 'settings-switch');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = choices[key];
    input.addEventListener('change', () => {
      choices[key] = input.checked;
      preview.refresh();
    });
    field.append(createElement('span', 'settings-field-text', t(`video.${key}`)), input);
    settings.append(field);
  }
  const format = createChoiceField(
    'video-format',
    () => t('video.format'),
    VIDEO_FORMATS.map((id) => [id, () => t(`video.formats.${id}`)] as const),
    (id) => {
      choices.format = id;
      preview.refresh();
    },
  );
  format.element.classList.add('video-format');
  format.select(choices.format);
  const stopHint = createElement('p', 'popup-text video-stop-hint', t('video.stopHint'));
  stopHint.prepend(createIcon('stop'));
  settings.append(format.element, stopHint);
  const body = createElement('div', 'record-body');
  body.append(createElement('p', 'popup-text', t('video.question')), preview.canvas, settings);
  popup.dialog.append(body);
  let isStarted = false;
  addConfirmation(popup, t('video.start'), () => {
    isStarted = true;
    preview.stop();
    storeVideoChoices(localStorage, choices);
    start(choices);
  });
  popup.dialog.addEventListener('close', () => {
    preview.stop();
    if (!isStarted) {
      cancel();
    }
  });
  showPopup(popup);
}
