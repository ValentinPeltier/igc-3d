import { AUTHOR, CLOUDFLARE_PRIVACY_URL, CNIL_COMPLAINT_URL, CONTACT_EMAIL } from '../config';
import { t } from '../i18n';
import { SHARE_DAYS } from '../share/shareLimits';
import { createDescriptions, createLink } from './aboutList';
import { createElement } from './dom';
import { createSection } from './page';

/** What the GDPR asks to tell: who is responsible, what is processed and why, by whom, and the rights. */
export function createPrivacyNotice(): HTMLElement {
  const email = createElement('a', 'about-link', CONTACT_EMAIL);
  email.href = `mailto:${CONTACT_EMAIL}`;
  const policy = createLink({ text: t('privacyNotice.cloudflarePolicy'), url: CLOUDFLARE_PRIVACY_URL });
  const cnil = createLink({ text: t('privacyNotice.cnil'), url: CNIL_COMPLAINT_URL });
  const list = createDescriptions([
    [t('privacyNotice.controller'), [`${AUTHOR.text}, `, email]],
    [t('privacyNotice.hosting'), [t('privacyNotice.hostingText')]],
    [t('privacyNotice.sharing'), [t('privacyNotice.sharingText', { days: SHARE_DAYS })]],
    [t('privacyNotice.audience'), [t('privacyNotice.audienceText')]],
    [t('privacyNotice.maps'), [t('privacyNotice.mapsText')]],
    [t('privacyNotice.transfers'), [`${t('privacyNotice.transfersText')} `, policy]],
    [t('privacyNotice.rights'), [t('privacyNotice.rightsText')]],
    [t('privacyNotice.complaint'), [`${t('privacyNotice.complaintText')} `, cnil]],
  ]);
  return createSection(t('privacyNotice.title'), [list]);
}
