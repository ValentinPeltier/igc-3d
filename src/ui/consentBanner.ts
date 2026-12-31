import type { Audience } from '../audience';
import { t } from '../i18n';
import { createButton, createElement, keepTranslated } from './dom';

export interface ConsentActions {
  choose: (isAccepted: boolean) => void;
  showDetails: () => void;
}

/**
 * Asks on the welcome screen whether the audience may be measured, without blocking it: the banner leaves with
 * that screen, and no answer is a refusal. Refusing and accepting have the same button.
 */
export function showConsentBanner(welcome: HTMLElement, audience: Audience, actions: ConsentActions): void {
  if (audience.getChoice() !== undefined) {
    return;
  }
  const banner = createElement('section', 'consent');
  keepTranslated(banner, () => banner.setAttribute('aria-label', t('consent.label')));
  const buttons = createElement('div', 'consent-actions');
  buttons.append(
    createButton('consent-more', () => t('consent.more'), actions.showDetails),
    createButton('popup-action', () => t('consent.refuse'), () => actions.choose(false)),
    createButton('popup-action', () => t('consent.accept'), () => actions.choose(true)),
  );
  banner.append(createElement('p', 'consent-text', () => t('consent.question')), buttons);
  audience.onChange(() => banner.remove());
  welcome.append(banner);
}
