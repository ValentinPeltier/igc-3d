import { t } from '../i18n';
import { closeOnOutsideClick, createButton, createElement } from './dom';
import { makeDraggable } from './draggable';

/** A window over the page, with its title at the top and its buttons at the bottom. */
export interface Popup {
  dialog: HTMLDialogElement;
  actions: HTMLElement;
}

/** Creates a popup that already has a button to cancel. It is removed from the page once closed. */
export function createPopup(
  title: string,
  dismissLabel = t('common.cancel'),
  closesOnOutsideClick = true,
): Popup {
  const dialog = createElement('dialog', 'popup');
  dialog.setAttribute('aria-label', title);
  if (closesOnOutsideClick) {
    closeOnOutsideClick(dialog);
  }
  const heading = createElement('h2', 'popup-title', title);
  dialog.append(heading);
  makeDraggable(dialog, heading);
  const actions = createElement('div', 'popup-actions');
  actions.append(createButton('popup-action', dismissLabel, () => dialog.close()));
  dialog.addEventListener('close', () => dialog.remove());
  return { dialog, actions };
}

/** Adds the button that does what the popup is about, then closes it. */
export function addConfirmation({ dialog, actions }: Popup, label: string, confirm: () => void): void {
  actions.append(
    createButton('popup-action popup-confirm', label, () => {
      confirm();
      dialog.close();
    }),
  );
}

/** Puts the buttons under the content, and opens the popup over the page. */
export function showPopup({ dialog, actions }: Popup): void {
  dialog.append(actions);
  document.body.append(dialog);
  dialog.showModal();
}
