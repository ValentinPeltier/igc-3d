import { AppError } from '../errors';
import { t } from '../i18n';
import { formatMoment } from '../share/sharedFlight';
import { SHARE_DAYS, type ShareQuota } from '../share/shareLimits';
import { createButton, createElement } from './dom';
import { createPopup, type Popup, showPopup } from './popup';
import { createIcon } from './icons';
import { showToast } from './toast';

type ShowQuota = (quota: ShareQuota) => void;
type CreateLink = (showQuota: ShowQuota) => Promise<string>;

/** Tells the conditions of sharing, then creates the link and gives it. */
export function openSharePopup(createLink: CreateLink, readQuota: () => Promise<ShareQuota | null>): void {
  const popup = createPopup(t('share.title'), t('common.close'));
  popup.dialog.append(
    createParagraph(t('share.publicTitle'), t('share.public')),
    createParagraph(t('share.storageTitle', { days: SHARE_DAYS }), t('share.storage')),
    createParagraph(t('share.detailsTitle'), t('share.details')),
  );
  const quota = createQuotaBox();
  popup.dialog.append(quota.element);
  let isUpToDate = false;
  addCreation(popup, () =>
    createLink((counted) => {
      isUpToDate = true;
      quota.show(counted);
    }),
  );
  showPopup(popup);
  void readQuota().then((read) => {
    // A link created in the meantime already gave newer counts.
    if (read && !isUpToDate) {
      quota.show(read);
    }
  });
}

/** One condition of sharing, under its few words. */
function createParagraph(title: string, text: string): HTMLElement {
  const paragraph = createElement('section', '');
  paragraph.append(createElement('h3', 'share-heading', title), createElement('p', 'popup-text', text));
  return paragraph;
}

/** The shares that are left, hidden until the hosting tells them. */
function createQuotaBox(): { element: HTMLElement; show: (quota: ShareQuota) => void } {
  const element = createElement('div', 'share-quota');
  element.setAttribute('role', 'status');
  element.hidden = true;
  const count = createElement('strong', 'share-quota-count');
  const next = createElement('p', 'share-quota-note');
  // A sliding window: there is no hour at which the whole number comes back.
  const window = createElement('p', 'share-quota-note', t('share.quotaWindow'));
  element.append(createElement('span', '', t('share.quota')), count, window, next);
  const show = ({ used, max, siteLeft, nextAt }: ShareQuota) => {
    const left = max - used;
    count.textContent = String(Math.min(left, siteLeft));
    // Once none is left, when to come back. A share of the sender does not free one of the site.
    next.hidden = left > 0 || nextAt === null;
    next.textContent = next.hidden ? '' : t('share.quotaNext', formatMoment(nextAt!));
    element.hidden = false;
  };
  return { element, show };
}

function addCreation(popup: Popup, createLink: () => Promise<string>): void {
  const reasonText = createElement('p', 'share-error-reason');
  const message = createElement('div', '');
  message.append(createElement('p', 'share-error-title', t('share.failed')), reasonText);
  const error = createElement('div', 'share-error');
  error.setAttribute('role', 'alert');
  error.append(createIcon('warning'), message);
  const create = createButton('popup-action popup-confirm', t('share.create'), async () => {
    create.disabled = true;
    create.textContent = t('share.creating');
    error.remove();
    try {
      showLink(popup, await createLink());
      create.remove();
    } catch (reason) {
      console.warn(reason);
      reasonText.textContent = reason instanceof AppError ? t(reason.messageKey, reason.params) : t('errors.shareFailed');
      popup.actions.before(error);
      create.disabled = false;
      create.textContent = t('share.retry');
    }
  });
  popup.actions.append(create);
}

/**
 * Firefox on Android never tells the page that its list of apps is done with, and shows it again when the
 * user comes back from another screen, such as the choice of the next file: the link is only copied there.
 */
function opensShareSheet(): boolean {
  return 'share' in navigator && !/Android.+Firefox\//.test(navigator.userAgent);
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
  if (opensShareSheet()) {
    actions.append(
      createButton('popup-action popup-confirm', t('share.send'), () => {
        navigator.share({ url: link }).catch(() => {});
      }),
    );
  } else {
    copy.classList.add('popup-confirm');
  }
}
