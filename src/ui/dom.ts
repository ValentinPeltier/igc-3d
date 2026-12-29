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

/** Creates a line with a label and a value, for a `dl` list. */
export function createValueRow(
  label: string,
  className = '',
): { row: HTMLElement; value: HTMLElement } {
  const row = createElement('div', `value-row ${className}`);
  const value = createElement('dd', 'value-row-value');
  row.append(createElement('dt', 'value-row-label', label), value);
  return { row, value };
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
