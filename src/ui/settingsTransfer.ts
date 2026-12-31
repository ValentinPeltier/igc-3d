import { SETTINGS_FILE_NAME } from '../config';
import { getLanguage, type Language, t } from '../i18n';
import type { SettingsStore } from '../settings';
import { readSettingsFile, type SharedSettings, writeSettingsFile } from '../settingsFile';
import { createButton, createElement } from './dom';
import { download } from './download';
import { addConfirmation, createPopup, showPopup } from './popup';
import { showToast } from './toast';

/** The line that saves the settings in a file, or takes those of a file made on another device. */
export function createSettingsTransfer(
  store: SettingsStore,
  changeLanguage: (language: Language) => boolean,
): HTMLElement {
  const input = createElement('input', 'file-input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    // Allows choosing the same file again.
    input.value = '';
    if (file) {
      // A file that cannot be read is refused like one without settings.
      const shared = readSettingsFile(await file.text().catch(() => ''));
      if (shared) {
        confirmImport(() => apply(shared));
      } else {
        showImportError();
      }
    }
  });
  const apply = ({ settings, language }: SharedSettings) => {
    store.replace(settings);
    const isLanguageSaved = language ? changeLanguage(language) : true;
    // Otherwise, the warning about it is already on the screen.
    if (store.isSaved && isLanguageSaved) {
      showToast(element.closest('dialog') ?? document.body, () => t('settings.importDone'));
    }
  };
  const save = () => {
    const content = writeSettingsFile(store.get(), getLanguage());
    download(new Blob([content], { type: 'application/json' }), SETTINGS_FILE_NAME);
  };

  const element = createElement('div', 'settings-field');
  const text = createElement('span', 'settings-field-text', () => t('settings.transfer'));
  text.append(createElement('small', 'settings-field-help', () => t('settings.transferHelp')));
  const buttons = createElement('div', 'settings-actions');
  buttons.append(
    createButton('outline-button', () => t('settings.export'), save),
    createButton('outline-button', () => t('settings.import'), () => input.click()),
  );
  element.append(text, buttons, input);
  return element;
}

/** Asks before the choices of the user are lost. */
function confirmImport(apply: () => void): void {
  const popup = createPopup(t('settings.importTitle'));
  popup.dialog.append(createElement('p', 'popup-text', t('settings.importQuestion')));
  addConfirmation(popup, t('settings.import'), apply);
  showPopup(popup);
}

function showImportError(): void {
  const popup = createPopup(t('settings.importTitle'), t('common.close'));
  popup.dialog.append(createElement('p', 'popup-text', t('settings.importError')));
  showPopup(popup);
}
