import { t } from '../i18n';
import { createButton, createElement } from './dom';

export interface FileDrop {
  /** Opens the file picker. */
  openPicker: () => void;
  /** Shows that a file is being read. */
  setBusy: (isBusy: boolean) => void;
  /** Hides the welcome screen, once a flight is shown. */
  hideWelcome: () => void;
}

/** Shows the welcome screen, and accepts a file dropped anywhere on the page. */
export function createFileDrop(
  parent: HTMLElement,
  onFile: (file: File) => void,
  onExample: () => void,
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
      onFile(file);
    }
  });

  const welcome = createElement('main', 'welcome');
  const button = createButton('welcome-button', t('fileDrop.button'), () => input.click());
  const example = createButton('welcome-example', t('fileDrop.example'), onExample);
  const actions = createElement('div', 'welcome-actions');
  actions.append(button, example);
  welcome.append(
    createElement('h1', 'welcome-title', t('app.title')),
    createElement('p', 'welcome-prompt', t('fileDrop.prompt')),
    actions,
  );
  parent.append(welcome, input);
  acceptDrops(onFile);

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
