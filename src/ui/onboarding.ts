import { SHOWS_CLOUDS } from '../config';
import { type MessageKey, type MessageParams, t } from '../i18n';
import { findInstallPlatform, readDevice } from '../pwa/installation';
import { SHARE_DAYS } from '../share/shareLimits';
import { createButton, createElement, keepTranslated, setText } from './dom';
import { createIcon, type IconName } from './icons';

/** Not a setting: the settings file of another device must not bring the tour back, or hide it. */
const STORAGE_KEY = 'onboarding';

interface Step {
  title: MessageKey;
  text: MessageKey;
  params?: MessageParams;
  icons: readonly IconName[];
}

const describeStep = (name: 'welcome' | 'replay' | 'camera' | 'map' | 'more', icons: readonly IconName[]): Step => ({
  title: `onboarding.steps.${name}.title`,
  text: `onboarding.steps.${name}.text`,
  icons,
});

/** A welcome, then the main features, each with the icons of its buttons, to recognize them in the control bar. */
const FEATURES: readonly Step[] = [
  // The icon of the application instead of buttons.
  describeStep('welcome', []),
  describeStep('replay', ['restart', 'play']),
  describeStep('camera', ['camera', 'angle']),
  describeStep('map', ['info', 'track', 'places', ...(SHOWS_CLOUDS ? (['clouds'] as const) : [])]),
  {
    title: 'onboarding.steps.share.title',
    text: 'onboarding.steps.share.text',
    params: { days: SHARE_DAYS },
    icons: ['shareLink'],
  },
  describeStep('more', ['otherFile', 'settings', 'record', 'fullscreen', 'about']),
];

/** Ends with the installation, on the phones and tablets that can do it. */
function listSteps(): readonly Step[] {
  const platform = findInstallPlatform(readDevice());
  if (!platform) {
    return FEATURES;
  }
  const install: Step = {
    title: 'onboarding.steps.install.title',
    text: `onboarding.steps.install.${platform}`,
    // The button of the browser to look for.
    icons: [platform === 'ios' ? 'share' : 'install'],
  };
  return [...FEATURES, install];
}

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
  const list = listSteps();
  const panels = list.map(createPanel);
  const steps = createElement('div', 'onboarding-steps');
  steps.setAttribute('aria-live', 'polite');
  steps.append(...panels);
  const dots = createDots(list.length);

  let current = 0;
  const skip = createButton('popup-action onboarding-skip', () => t('onboarding.skip'), () => dialog.close());
  const previous = createButton('popup-action', () => t('onboarding.previous'), () => show(current - 1));
  const next = createButton('popup-action popup-confirm', '', () =>
    current === list.length - 1 ? dialog.close() : show(current + 1),
  );
  next.autofocus = true;
  const actions = createElement('div', 'popup-actions');
  actions.append(skip, previous, next);

  function show(step: number): void {
    current = step;
    const isLast = step === list.length - 1;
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

function createPanel({ title, text, params, icons }: Step): HTMLElement {
  const buttons = createElement('div', 'onboarding-icons');
  buttons.append(...(icons.length > 0 ? icons.map(createIcon) : [createLogo()]));
  const panel = createElement('section', 'onboarding-step');
  panel.append(
    buttons,
    createElement('h2', 'popup-title', () => t(title)),
    createElement('p', 'popup-text', () => t(text, params)),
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
function createDots(count: number): { element: HTMLElement; select: (step: number) => void } {
  const element = createElement('div', 'onboarding-dots');
  element.setAttribute('role', 'img');
  const dots = Array.from({ length: count }, () => createElement('span', 'onboarding-dot'));
  element.append(...dots);
  return {
    element,
    select(step) {
      dots.forEach((dot, index) => dot.classList.toggle('is-current', index === step));
      keepTranslated(element, () =>
        element.setAttribute('aria-label', t('onboarding.progress', { step: step + 1, count })),
      );
    },
  };
}
