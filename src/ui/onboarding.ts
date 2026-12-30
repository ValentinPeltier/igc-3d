import { SHOWS_CLOUDS } from '../config';
import { t } from '../i18n';
import { createButton, createElement, keepTranslated, setText } from './dom';
import { createIcon, type IconName } from './icons';

/** Not a setting: the settings file of another device must not bring the tour back, or hide it. */
const STORAGE_KEY = 'onboarding';

/** A welcome, then the main features, each with the icons of its buttons, to recognize them in the control bar. */
const STEPS = [
  // The icon of the application instead of buttons.
  { name: 'welcome', icons: [] },
  { name: 'replay', icons: ['restart', 'play'] },
  { name: 'camera', icons: ['camera', 'angle'] },
  { name: 'map', icons: ['info', 'track', 'places', ...(SHOWS_CLOUDS ? (['clouds'] as const) : [])] },
  { name: 'more', icons: ['otherFile', 'settings', 'record', 'fullscreen', 'about'] },
] as const satisfies readonly { name: string; icons: readonly IconName[] }[];

/** Tells whether the tour was already closed on this device. */
export function isOnboardingDone(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return storage.getItem(STORAGE_KEY) !== null;
  } catch {
    // Private browsing can block the storage.
    return false;
  }
}

/** Keeps the tour from showing again. */
export function markOnboardingDone(storage: Pick<Storage, 'setItem'>): void {
  try {
    storage.setItem(STORAGE_KEY, 'done');
  } catch {
    // It shows again at the next visit.
  }
}

/** Presents the main features over the page, one step at a time, until the visitor finishes or skips. */
export function showOnboarding(parent: HTMLElement, onClose: () => void): void {
  const dialog = createElement('dialog', 'popup onboarding');
  keepTranslated(dialog, () => dialog.setAttribute('aria-label', t('onboarding.label')));
  const panels = STEPS.map(createPanel);
  const steps = createElement('div', 'onboarding-steps');
  steps.setAttribute('aria-live', 'polite');
  steps.append(...panels);
  const dots = createDots();

  let current = 0;
  const skip = createButton('popup-action onboarding-skip', () => t('onboarding.skip'), () => dialog.close());
  const previous = createButton('popup-action', () => t('onboarding.previous'), () => show(current - 1));
  const next = createButton('popup-action popup-confirm', '', () =>
    current === STEPS.length - 1 ? dialog.close() : show(current + 1),
  );
  next.autofocus = true;
  const actions = createElement('div', 'popup-actions');
  actions.append(skip, previous, next);

  function show(step: number): void {
    current = step;
    const isLast = step === STEPS.length - 1;
    panels.forEach((panel, index) => panel.classList.toggle('is-current', index === step));
    dots.select(step);
    previous.hidden = step === 0;
    skip.hidden = isLast;
    keepTranslated(next, () => setText(next, t(isLast ? 'onboarding.start' : 'onboarding.next')));
    // The focus must not be lost with a button that goes away.
    if (document.activeElement === previous && previous.hidden) {
      next.focus();
    }
  }

  // Also after the Escape key.
  dialog.addEventListener('close', () => {
    onClose();
    dialog.remove();
  });
  dialog.append(steps, dots.element, actions);
  parent.append(dialog);
  show(0);
  dialog.showModal();
}

function createPanel({ name, icons }: (typeof STEPS)[number]): HTMLElement {
  const buttons = createElement('div', 'onboarding-icons');
  buttons.append(...(icons.length > 0 ? icons.map(createIcon) : [createLogo()]));
  const panel = createElement('section', 'onboarding-step');
  panel.append(
    buttons,
    createElement('h2', 'popup-title', () => t(`onboarding.steps.${name}.title`)),
    createElement('p', 'popup-text', () => t(`onboarding.steps.${name}.text`)),
  );
  return panel;
}

function createLogo(): HTMLImageElement {
  const logo = createElement('img', 'onboarding-logo');
  logo.src = '/favicon.svg';
  logo.alt = '';
  return logo;
}

/** One dot for each step, the current one longer. */
function createDots(): { element: HTMLElement; select: (step: number) => void } {
  const element = createElement('div', 'onboarding-dots');
  element.setAttribute('role', 'img');
  const dots = STEPS.map(() => createElement('span', 'onboarding-dot'));
  element.append(...dots);
  return {
    element,
    select(step) {
      dots.forEach((dot, index) => dot.classList.toggle('is-current', index === step));
      keepTranslated(element, () =>
        element.setAttribute('aria-label', t('onboarding.progress', { step: step + 1, count: STEPS.length })),
      );
    },
  };
}
