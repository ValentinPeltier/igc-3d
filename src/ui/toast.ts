import { TOAST_DURATION_S, WARNING_DURATION_S } from '../config';
import { createElement, type Text } from './dom';
import { createIcon } from './icons';

/**
 * Says at the bottom of the screen that an action succeeded, or why it did not, then leaves on its own.
 * `parent` is the open dialog when there is one, which would otherwise cover the message.
 */
export function showToast(parent: Element, text: Text, kind: 'success' | 'warning' = 'success'): void {
  const toast = createElement('p', `toast toast-${kind}`, text);
  toast.setAttribute('role', 'status');
  toast.prepend(createIcon(kind === 'success' ? 'check' : 'warning'));
  // Several changes in a row would pile up the same warning.
  document.querySelector('.toast')?.remove();
  parent.append(toast);
  setTimeout(() => toast.remove(), (kind === 'success' ? TOAST_DURATION_S : WARNING_DURATION_S) * 1000);
}

/** The dialog opened last, or else the page. */
export function findToastParent(): Element {
  return [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
}
