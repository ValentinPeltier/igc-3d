import { UI_REFRESH_HZ } from '../config';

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
