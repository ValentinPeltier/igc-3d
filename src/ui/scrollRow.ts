import { createElement, createIconButton } from './dom';
import { t } from '../i18n';

export interface ScrollRow {
  element: HTMLElement;
  /** Holds the content, which scrolls sideways. */
  list: HTMLElement;
  /** Looks again at what is out of sight, after the content changed. */
  refresh: () => void;
}

/** Part of the width that one press on an arrow scrolls. */
const PRESS_SHARE = 0.8;

/**
 * A single line that scrolls sideways, so that its height never changes. An arrow on a fade shows each side where
 * more is waiting, and scrolls to it: a mouse cannot drag a line.
 */
export function createScrollRow(className: string): ScrollRow {
  const element = createElement('div', 'scroll-row');
  const list = createElement('div', `scroll-row-list ${className}`);
  const createArrow = (side: 'left' | 'right', way: number) => {
    const label = () => t(side === 'left' ? 'settings.scrollLeft' : 'settings.scrollRight');
    const arrow = createIconButton('chevron', label, () =>
      list.scrollBy({ left: way * list.clientWidth * PRESS_SHARE, behavior: 'smooth' }),
    );
    arrow.classList.add('scroll-row-arrow', `is-${side}`);
    // The keyboard walks through the choices themselves, which scrolls to them.
    arrow.tabIndex = -1;
    return arrow;
  };
  const [left, right] = [createArrow('left', -1), createArrow('right', 1)];
  const refresh = () => {
    left.hidden = list.scrollLeft < 1;
    right.hidden = list.scrollLeft + list.clientWidth > list.scrollWidth - 1;
  };
  list.addEventListener('scroll', refresh, { passive: true });
  new ResizeObserver(refresh).observe(list);
  element.append(list, left, right);
  return { element, list, refresh };
}
