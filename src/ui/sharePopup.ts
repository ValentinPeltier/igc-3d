import { AppError } from '../errors';
import { t } from '../i18n';
import { formatMoment } from '../share/sharedFlight';
import { SHARE_DAYS, type ShareQuota } from '../share/shareLimits';
import { createButton, createElement } from './dom';
import { createPopup, type Popup, showPopup } from './popup';
import { showToast } from './toast';

type ShowQuota = (quota: ShareQuota) => void;
type CreateLink = (isAnonymous: boolean, showQuota: ShowQuota) => Promise<string>;

/** Tells the conditions of sharing, then creates the link and gives it. */
export function openSharePopup(createLink: CreateLink, readQuota: () => Promise<ShareQuota | null>): void {
  const popup = createPopup(t('share.title'), t('common.close'));
  const field = createElement('label', 'settings-field');
  const anonymous = createElement('input', 'settings-switch');
  anonymous.type = 'checkbox';
  anonymous.setAttribute('role', 'switch');
  field.append(createElement('span', 'settings-field-text', t('share.anonymous')), anonymous);
  popup.dialog.append(
    createElement('p', 'popup-text', t('share.public')),
    createElement('p', 'popup-text', t('share.storage', { days: SHARE_DAYS })),
    field,
    createElement('p', 'popup-text share-hint', t('share.anonymousHint')),
  );
  const quota = createElement('p', 'popup-text');
  quota.setAttribute('role', 'status');
  popup.dialog.append(quota);
  let isUpToDate = false;
  addCreation(popup, anonymous, (isAnonymous) =>
    createLink(isAnonymous, (counted) => {
      isUpToDate = true;
      quota.textContent = describeQuota(counted);
    }),
  );
  showPopup(popup);
  void readQuota().then((read) => {
    // A link created in the meantime already gave newer counts.
    if (read && !isUpToDate) {
      quota.textContent = describeQuota(read);
    }
  });
}

/** How many shares are used and left, and when one is freed. */
function describeQuota({ used, max, siteLeft, nextAt }: ShareQuota): string {
  const left = max - used;
  const sentences = [t('share.quota', { used, max, left })];
  if (nextAt !== null) {
    sentences.push(t('share.quotaNext', formatMoment(nextAt)));
  }
  if (siteLeft < left) {
    sentences.push(t('share.quotaSite', { left: siteLeft }));
  }
  return sentences.join(' ');
}

function addCreation(
  popup: Popup,
  anonymous: HTMLInputElement,
  createLink: (isAnonymous: boolean) => Promise<string>,
): void {
  const error = createElement('p', 'popup-text');
  error.setAttribute('role', 'alert');
  const create = createButton('popup-action popup-confirm', t('share.create'), async () => {
    create.disabled = anonymous.disabled = true;
    create.textContent = t('share.creating');
    error.remove();
    try {
      showLink(popup, await createLink(anonymous.checked));
      create.remove();
    } catch (reason) {
      console.warn(reason);
      error.textContent = reason instanceof AppError ? t(reason.messageKey, reason.params) : t('errors.shareFailed');
      popup.actions.before(error);
      create.disabled = anonymous.disabled = false;
      create.textContent = t('share.create');
    }
  });
  popup.actions.append(create);
}

function showLink({ dialog, actions }: Popup, link: string): void {
  const field = createElement('input', 'share-link');
  field.readOnly = true;
  field.value = link;
  field.setAttribute('aria-label', t('share.link'));
  field.addEventListener('focus', () => field.select());
  actions.before(field);
  const copy = createButton('popup-action', t('share.copy'), async () => {
    try {
      await navigator.clipboard.writeText(link);
      showToast(dialog, t('share.copied'));
    } catch {
      // Without access to the clipboard, the link is selected to be copied by hand.
      field.focus();
    }
  });
  actions.append(copy);
  // The list of apps of the phone. A separate button, because it must follow a press without waiting.
  if ('share' in navigator) {
    actions.append(
      createButton('popup-action popup-confirm', t('share.send'), () => {
        navigator.share({ url: link }).catch(() => {});
      }),
    );
  } else {
    copy.classList.add('popup-confirm');
  }
}
