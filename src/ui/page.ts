import { t } from '../i18n';
import { closeOnOutsideClick, createButton, createElement, setLabel, type Text } from './dom';
import { makeDraggable } from './draggable';
import { createIcon } from './icons';

/**
 * Screens large enough for a page to be a window over the map, unlike those of phones, even held
 * sideways. The same query is in styles.css.
 */
export const WINDOWED_PAGES_QUERY = '(min-width: 600px) and (min-height: 500px)';

/** A page over the whole screen of a phone, or in a window on a computer, which leaves the flight as it was once closed. */
export interface Page {
  dialog: HTMLDialogElement;
  content: HTMLElement;
}

/** Creates a page with its title and its close button. `name` identifies the title. */
export function createPage(parent: HTMLElement, name: string, title: Text): Page {
  const dialog = createElement('dialog', 'page');
  const content = createElement('div', 'page-content');
  const header = createElement('header', 'page-header');
  const heading = createElement('h1', 'page-title', title);
  heading.id = `${name}-title`;
  dialog.setAttribute('aria-labelledby', heading.id);
  closeOnOutsideClick(dialog);
  const close = createButton('control-button', '', () => dialog.close());
  close.append(createIcon('close'));
  setLabel(close, () => t('common.close'));
  header.append(heading, close);
  makeDraggable(dialog, header);
  content.append(header);
  dialog.append(content);
  parent.append(dialog);
  return { dialog, content };
}

/** Creates a part of a page. */
export function createSection(title: Text, content: readonly HTMLElement[]): HTMLElement {
  const section = createElement('section', 'page-section');
  const header = createElement('div', 'page-section-header');
  header.append(createElement('h2', 'page-section-title', title));
  section.append(header, ...content);
  return section;
}
