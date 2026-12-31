import type { Failure } from '../failures';
import { t } from '../i18n';
import { createButton, createElement } from './dom';

/** Takes over the whole page, to say why the site cannot be used and what to do. Only the first one shows. */
export function showFailure(failure: Failure): void {
  if (document.querySelector('.failure')) {
    return;
  }
  const screen = createElement('div', 'failure');
  screen.setAttribute('role', 'alert');
  screen.append(
    createElement('h1', 'failure-title', () => t(`failure.${failure}.title`)),
    createElement('p', 'failure-help', () => t(`failure.${failure}.help`)),
  );
  // Reloading does not make a browser newer.
  if (failure !== 'oldBrowser') {
    screen.append(createButton('welcome-button', () => t('failure.reload'), () => location.reload()));
  }
  document.body.append(screen);
}
