import { createIcon, type IconName } from './icons';
import { UI_REFRESH_HZ } from '../config';
import { onLanguageChange } from '../i18n';

const NO_BREAK_SPACE = '\u00A0';

/** A text that never changes, or a function that gives it in the current language. */
export type Text = string | (() => string);

const translated = new Map<Node, () => void>();
onLanguageChange(() => {
  for (const [node, write] of translated) {
    if (node.isConnected) {
      write();
    } else {
      // It left the page, as a closed message does.
      translated.delete(node);
    }
  }
});

/** Writes the text of a node now, then after each change of language. A node has one such function. */
export function keepTranslated(node: Node, write: () => void): void {
  translated.set(node, write);
  write();
}

/** Creates an element with a class and a text. */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text: Text = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (typeof text === 'string') {
    element.textContent = text;
  } else {
    // Its own node: other elements can follow the text.
    const node = document.createTextNode('');
    keepTranslated(node, () => (node.data = text()));
    element.append(node);
  }
  return element;
}

/** Writes a text only when it changes: the browser would lay out and paint the same one again. */
export function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

/** Creates a button with a text or a symbol. */
export function createButton(
  className: string,
  text: Text,
  onClick: () => void,
): HTMLButtonElement {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

/** Names an element that shows a symbol, for screen readers and as a tooltip. */
export function setLabel(element: HTMLElement, label: Text): void {
  keepTranslated(element, () => {
    const text = typeof label === 'string' ? label : label();
    element.setAttribute('aria-label', text);
    element.title = text;
  });
}

/** Joins a number and its unit so that they stay on the same line. */
export function withUnit(value: string, unit: string): string {
  return `${value}${NO_BREAK_SPACE}${unit}`;
}

/** Limits a display update to UI_REFRESH_HZ. */
export function throttleRefresh(action: () => void): () => void {
  let lastRunMs = 0;
  return () => {
    const nowMs = performance.now();
    if (nowMs - lastRunMs >= 1000 / UI_REFRESH_HZ) {
      lastRunMs = nowMs;
      action();
    }
  };
}

/** Creates a button that only shows an icon, named by its label. */
export function createIconButton(
  icon: IconName,
  label: Text,
  onClick: () => void,
): HTMLButtonElement {
  const button = createButton('control-button', '', onClick);
  button.append(createIcon(icon));
  setLabel(button, label);
  return button;
}

/**
 * Closes a modal dialog on a click beside it, like the Escape key. Not every browser of the phones does it by
 * itself.
 */
export function closeOnOutsideClick(dialog: HTMLDialogElement): void {
  // Both ends of the click: a drag that starts inside, on a slider for instance, must not close it.
  const isOutside = ({ target, clientX, clientY }: MouseEvent) => {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return target === dialog && (clientX < left || clientX > right || clientY < top || clientY > bottom);
  };
  let startedOutside = false;
  dialog.addEventListener('pointerdown', (event) => (startedOutside = isOutside(event)));
  dialog.addEventListener('click', (event) => {
    if (startedOutside && isOutside(event)) {
      dialog.close();
    }
    startedOutside = false;
  });
}
