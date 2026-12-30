import { LOADER_FADE_MS } from '../config';
import { formatPercent, t } from '../i18n';
import { createLoadingProgress, type LoadingStep } from '../loadingProgress';
import { createElement } from './dom';

export interface Loader {
  /** Moves the bar: the step is done up to this share, from 0 to 1. */
  report: (step: LoadingStep, share: number) => void;
  /** Fades into the site, then takes the loader away. */
  remove: () => void;
}

/** Covers the page while the site loads, with a bar of its progress. */
export function createLoader(parent: HTMLElement): Loader {
  const element = createElement('div', 'loader');
  const bar = createElement('div', 'loader-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', t('loader.text'));
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  const fill = createElement('div', 'loader-fill');
  bar.append(fill);
  const percent = createElement('p', 'loader-percent');
  element.append(createElement('p', 'loader-text', () => t('loader.text')), bar, percent);
  const progress = createLoadingProgress();
  const show = (total: number) => {
    fill.style.transform = `scaleX(${total})`;
    percent.textContent = formatPercent(total);
    bar.setAttribute('aria-valuenow', String(Math.floor(total * 100)));
  };
  show(0);
  parent.append(element);
  return {
    report: (step, share) => show(progress(step, share)),
    remove() {
      // The site answers from the start of the fade.
      element.style.pointerEvents = 'none';
      const fade = element.animate({ opacity: [1, 0] }, { duration: LOADER_FADE_MS, easing: 'ease-in-out', fill: 'forwards' });
      fade.onfinish = () => element.remove();
    },
  };
}
