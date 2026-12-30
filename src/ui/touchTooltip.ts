import { LONG_PRESS_MAX_MOVE_PX, LONG_PRESS_MS, TOOLTIP_AFTER_RELEASE_MS } from '../config';
import { createElement } from './dom';
import { placeNear } from './placement';

/**
 * Shows the name of a button while a finger holds it, as the browser does for a mouse that stays over it.
 * The button does nothing then: the user only wanted to know what it is for.
 */
export function showNamesOnLongPress(parent: HTMLElement): void {
  const tooltip = createElement('div', 'touch-tooltip');
  // In the layer over the pages, without closing the lists that are open.
  tooltip.popover = 'manual';
  tooltip.setAttribute('aria-hidden', 'true');
  parent.append(tooltip);
  let timer = 0;
  let pressed: { button: HTMLElement; x: number; y: number } | null = null;
  let ignoresClick = false;

  const show = (button: HTMLElement) => {
    ignoresClick = true;
    tooltip.textContent = button.title;
    tooltip.showPopover();
    placeNear(tooltip, button);
  };
  const release = () => {
    clearTimeout(timer);
    pressed = null;
    timer = window.setTimeout(() => tooltip.hidePopover(), TOOLTIP_AFTER_RELEASE_MS);
  };
  const options = { capture: true, passive: true };
  window.addEventListener('pointerdown', (event) => {
    clearTimeout(timer);
    tooltip.hidePopover();
    ignoresClick = false;
    const button = event.pointerType === 'mouse' || !event.isPrimary ? null : findNamed(event.target);
    pressed = button && { button, x: event.clientX, y: event.clientY };
    if (button) {
      timer = window.setTimeout(() => show(button), LONG_PRESS_MS);
    }
  }, options);
  window.addEventListener('pointermove', (event) => {
    const isFar = pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > LONG_PRESS_MAX_MOVE_PX;
    if (isFar && !ignoresClick) {
      release();
    }
  }, options);
  window.addEventListener('pointerup', release, options);
  window.addEventListener('pointercancel', release, options);
  // The menu of the browser would cover the name.
  window.addEventListener('contextmenu', (event) => pressed && event.preventDefault(), { capture: true });
  window.addEventListener('click', (event) => {
    if (ignoresClick && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    ignoresClick = false;
  }, { capture: true });
}

const findNamed = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('button[title]') : null;
