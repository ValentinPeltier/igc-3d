import { DONATION_PROMPT_LOADS, DONATION_URL } from '../config';
import { t } from '../i18n';
import { createElement } from './dom';
import { showFireworks } from './fireworks';
import { createIcon } from './icons';
import { createPopup, showPopup } from './popup';

/** Celebrates the flights replayed, with fireworks, and offers to buy the author a coffee. */
export function openDonationPopup(parent: HTMLElement): void {
  // It comes up by itself: a tap meant for the map must not close it for good.
  const popup = createPopup(
    t('donation.title', { count: DONATION_PROMPT_LOADS }),
    t('donation.dismiss'),
    false,
  );
  popup.dialog.classList.add('donation-popup');
  const logo = createElement('img', 'donation-logo');
  logo.src = '/favicon.svg';
  logo.alt = '';
  popup.dialog.prepend(logo);
  popup.dialog.append(
    createElement('p', 'popup-text', t('donation.enjoying')),
    createElement('p', 'popup-text', t('donation.support')),
  );
  popup.actions.append(createDonateLink(() => popup.dialog.close()));
  // Before the popup, which then stands above the sky.
  const removeFireworks = showFireworks(parent);
  popup.dialog.addEventListener('close', removeFireworks);
  showPopup(popup);
}

function createDonateLink(onFollow: () => void): HTMLAnchorElement {
  const link = createElement('a', 'popup-action popup-confirm donation-link', t('about.donateButton'));
  link.href = DONATION_URL;
  link.target = '_blank';
  link.rel = 'noopener';
  link.prepend(createIcon('coffee'));
  link.addEventListener('click', onFollow);
  return link;
}
