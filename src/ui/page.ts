import { t } from '../i18n';
import { createButton, createElement, setLabel } from './dom';
import { createIcon } from './icons';

/** A page over the whole screen, which leaves the flight as it was once closed. */
export interface Page {
  dialog: HTMLDialogElement;
  content: HTMLElement;
}

/** Creates a page with its title and its close button. `name` identifies the title. */
export function createPage(parent: HTMLElement, name: string, title: string): Page {
  const dialog = createElement('dialog', 'page');
  const content = createElement('div', 'page-content');
  const header = createElement('header', 'page-header');
  const heading = createElement('h1', 'page-title', title);
  heading.id = `${name}-title`;
  dialog.setAttribute('aria-labelledby', heading.id);
  const close = createButton('control-button', '', () => dialog.close());
  close.append(createIcon('close'));
  setLabel(close, t('common.close'));
  header.append(heading, close);
  content.append(header);
  dialog.append(content);
  parent.append(dialog);
  return { dialog, content };
}

export function createSection(title: string, content: readonly HTMLElement[]): HTMLElement {
  const section = createElement('section', 'page-section');
  section.append(createElement('h2', 'page-section-title', title), ...content);
  return section;
}
