import { getLanguage, type Language, LANGUAGES, t } from '../i18n';
import { createButton, createElement } from './dom';
import { LANGUAGE_NAMES } from './settingsPage';

export interface FileDrop {
  /** Opens the file picker. */
  openPicker: () => void;
  /** Shows that a file is being read. */
  setBusy: (isBusy: boolean) => void;
  /** Hides the welcome screen, once a flight is shown. */
  hideWelcome: () => void;
}

export interface FileDropActions {
  openFile: (file: File) => void;
  openExample: () => void;
  openAbout: () => void;
  changeLanguage: (language: Language) => void;
}

/** Shows the welcome screen, and accepts a file dropped anywhere on the page. */
export function createFileDrop(
  parent: HTMLElement,
  actions: FileDropActions,
): FileDrop {
  const input = createElement('input', 'file-input');
  input.type = 'file';
  input.accept = '.igc,.IGC';
  input.hidden = true;
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    // Allows choosing the same file again.
    input.value = '';
    if (file) {
      actions.openFile(file);
    }
  });

  const welcome = createElement('main', 'welcome');
  const button = createButton('welcome-button', t('fileDrop.button'), () => input.click());
  const example = createButton('welcome-example', t('fileDrop.example'), actions.openExample);
  const buttons = createElement('div', 'welcome-actions');
  buttons.append(button, example);
  const links = createElement('div', 'welcome-links');
  links.append(
    ...LANGUAGES.filter((language) => language !== getLanguage()).map((language) => {
      const link = createButton('welcome-link', LANGUAGE_NAMES[language], () =>
        actions.changeLanguage(language),
      );
      link.lang = language;
      return link;
    }),
    createButton('welcome-link', t('welcome.about'), actions.openAbout),
  );
  welcome.append(
    createElement('h1', 'welcome-title', t('app.title')),
    createElement('p', 'welcome-prompt', t('fileDrop.prompt')),
    buttons,
    links,
  );
  parent.append(welcome, input);
  acceptDrops(actions.openFile);

  return {
    openPicker: () => input.click(),
    setBusy(isBusy) {
      button.disabled = isBusy;
      example.disabled = isBusy;
      document.body.classList.toggle('is-loading', isBusy);
    },
    hideWelcome: () => welcome.remove(),
  };
}

function acceptDrops(onFile: (file: File) => void): void {
  const setDragging = (isDragging: boolean) =>
    document.body.classList.toggle('is-dragging', isDragging);

  window.addEventListener('dragover', (event) => {
    // Without this, the browser opens the dropped file instead of the page.
    event.preventDefault();
    setDragging(true);
  });
  window.addEventListener('dragleave', (event) => {
    // The event also fires between elements: only leaving the page has no related target.
    if (!event.relatedTarget) {
      setDragging(false);
    }
  });
  window.addEventListener('drop', (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer?.files[0];
    if (file) {
      onFile(file);
    }
  });
}
