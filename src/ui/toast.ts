import { TOAST_DURATION_S } from '../config';
import { createElement, type Text } from './dom';

/**
 * Says at the bottom of the screen that an action succeeded, then leaves on its own. `parent` is the open
 * dialog when there is one, which would otherwise cover the message.
 */
export function showToast(parent: Element, text: Text): void {
  const toast = createElement('p', 'toast', text);
  toast.setAttribute('role', 'status');
  parent.append(toast);
  setTimeout(() => toast.remove(), TOAST_DURATION_S * 1000);
}
