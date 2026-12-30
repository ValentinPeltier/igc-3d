import { createIcon, type IconName } from './icons';
import { UI_REFRESH_HZ } from '../config';

const NO_BREAK_SPACE = '\u00A0';

/** Creates an element with a class and a text. */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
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
  text: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

/** Names an element that shows a symbol, for screen readers and as a tooltip. */
export function setLabel(element: HTMLElement, label: string): void {
  element.setAttribute('aria-label', label);
  element.title = label;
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
  label: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = createButton('control-button', '', onClick);
  button.append(createIcon(icon));
  setLabel(button, label);
  return button;
}
