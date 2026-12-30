import { WARNING_DURATION_S } from '../config';
import { type Message, t } from '../i18n';
import { createButton, createElement } from './dom';

/** Shows errors and warnings at the top of the page. */
export class Notifications {
  private readonly list = createElement('div', 'notifications');

  constructor(parent: HTMLElement) {
    parent.append(this.list);
  }

  /** Shows an error until the user closes it. */
  showError(message: Message): void {
    const banner = createElement('div', 'notification notification-error');
    banner.setAttribute('role', 'alert');
    banner.append(
      createElement('p', 'notification-text', () => t(message.key, message.params)),
      createButton('notification-close', () => t('common.close'), () => banner.remove()),
    );
    this.list.append(banner);
  }

  /** Shows warnings that disappear on their own. */
  showWarnings(messages: readonly Message[]): void {
    if (messages.length === 0) {
      return;
    }
    const banner = createElement('div', 'notification notification-warning');
    banner.setAttribute('role', 'status');
    for (const message of messages) {
      banner.append(
        createElement('p', 'notification-text', () => t(message.key, message.params)),
      );
    }
    this.list.append(banner);
    setTimeout(() => banner.remove(), WARNING_DURATION_S * 1000);
  }

  /** Removes the messages about the previous file. */
  clear(): void {
    this.list.replaceChildren();
  }
}
