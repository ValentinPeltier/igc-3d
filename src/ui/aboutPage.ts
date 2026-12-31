import type { Audience } from '../audience';
import { CONTACT_EMAIL, DONATION_URL, SHOWS_CLOUDS } from '../config';
import { type MessageKey, onLanguageChange, t } from '../i18n';
import { describeChangelog } from './aboutChangelog';
import { describeControls } from './aboutControls';
import { describeCredits } from './aboutCredits';
import { createDescriptions, createEmailLink, createLink } from './aboutList';
import { createAudienceSection } from './audienceSection';
import { createButton, createElement } from './dom';
import { createGroundSample } from './groundSample';
import { createIcon } from './icons';
import { createPage, createSection } from './page';
import { createPrivacyNotice } from './privacyNotice';
import { createTabs } from './tabs';

const listParts = (showIntroduction: () => void, audienceSection: HTMLElement) => [
  { name: 'app', label: () => t('about.tabs.app'), describe: () => describeApp(showIntroduction, audienceSection) },
  { name: 'controls', label: () => t('about.tabs.controls'), describe: describeControls },
  { name: 'credits', label: () => t('about.tabs.credits'), describe: describeCredits },
  { name: 'version', label: () => t('about.tabs.version'), describe: describeChangelog },
];

export interface AboutPage {
  open: () => void;
  /** Opens it on what it says of the audience measurement. */
  showAudience: () => void;
}

/** Creates the page about the site, with a tab for each subject. */
export function createAboutPage(
  parent: HTMLElement,
  showIntroduction: () => void,
  audience: Audience,
  chooseAudience: (isAccepted: boolean) => void,
): AboutPage {
  const { dialog, content } = createPage(parent, 'about', () => t('about.title'));
  dialog.classList.add('tabbed-page');
  // Made once: it follows the choice and the language by itself.
  const audienceSection = createAudienceSection(audience, chooseAudience);
  const parts = listParts(showIntroduction, audienceSection).map((part) => ({
    ...part,
    element: createElement('div', 'about-part'),
  }));
  content.append(
    createTabs(parts.map(({ name, label, element }) => ({ name, label, content: [element] }))),
  );
  const write = () => parts.forEach(({ element, describe }) => element.replaceChildren(...describe()));
  write();
  onLanguageChange(write);
  const open = () => dialog.showModal();
  const showAudience = () => {
    open();
    dialog.querySelector<HTMLElement>('#tab-app')!.click();
    audienceSection.scrollIntoView();
  };
  return { open, showAudience };
}

function describeApp(showIntroduction: () => void, audienceSection: HTMLElement): HTMLElement[] {
  const introduction = createElement('div', 'about-introduction');
  const replay = createButton('outline-button about-replay', t('about.replayIntroduction'), showIntroduction);
  replay.prepend(createIcon('film'));
  introduction.append(
    createElement('p', 'about-text', t('about.purpose')),
    replay,
  );
  return [
    introduction,
    createSection(t('about.contact'), [describeContact()]),
    createSection(t('about.donate'), [describeDonation()]),
    createSection(t('about.data'), describePrivacy()),
    audienceSection,
    createPrivacyNotice(),
    createSection(t('about.countries'), describeCountries()),
    createSection(t('about.limits'), [describeLimits()]),
  ];
}

function describeContact(): HTMLElement {
  const text = createElement('p', 'about-text', `${t('about.contactText')} `);
  text.append(createEmailLink(CONTACT_EMAIL));
  return text;
}

function describeDonation(): HTMLElement {
  const button = createLink({ text: t('about.donateButton'), url: DONATION_URL });
  button.className = 'donate-button';
  button.prepend(createIcon('coffee'));
  const content = createElement('div', 'about-introduction');
  content.append(createElement('p', 'about-text', t('about.donateText')), button);
  return content;
}

/** Says first, and in bold, that the file never leaves the device. */
function describePrivacy(): HTMLElement[] {
  const promise = createElement('p', 'about-text');
  promise.append(
    createElement('strong', '', t('about.privacyPromise')),
    ` ${t('about.noAccount')}`,
  );
  const requests = t(SHOWS_CLOUDS ? 'about.privacyWithWeather' : 'about.privacy');
  const paragraphs = createElement('div', 'about-introduction');
  paragraphs.append(promise, createElement('p', 'about-text', `${requests} ${t('about.servicesSee')}`));
  return [paragraphs];
}

function describeCountries(): HTMLElement[] {
  const samples = createElement('div', 'about-countries');
  samples.append(
    createCountry('sharp', t('about.sharpTitle'), t('about.sharp')),
    createCountry('blurry', t('about.blurryTitle'), t('about.blurry')),
  );
  return [
    createElement('p', 'about-text', t('about.scale')),
    samples,
    createElement('p', 'about-text', t('about.terrainByCountry')),
  ];
}

function createCountry(
  detail: Parameters<typeof createGroundSample>[0],
  title: string,
  text: string,
): HTMLElement {
  const country = createElement('div', 'about-country');
  const description = createElement('div', 'about-country-text');
  description.append(
    createElement('h3', 'about-country-title', title),
    createElement('p', 'about-text', text),
  );
  country.append(createGroundSample(detail), description);
  return country;
}

function describeLimits(): HTMLElement {
  const limits: [MessageKey, MessageKey][] = [
    ['about.altitude', 'about.altitudeLimit'],
    ['about.track', 'about.trackLimit'],
    ['about.speed', 'about.speedLimit'],
    ['about.wing', 'about.wingLimit'],
    ['about.time', 'about.timeLimit'],
    ['about.landscape', 'about.landscapeLimit'],
    ['about.light', 'about.lightLimit'],
    ...(SHOWS_CLOUDS ? [['about.weather', 'about.weatherLimit'] as [MessageKey, MessageKey]] : []),
    ['about.places', 'about.placesLimit'],
    ['about.availability', 'about.availabilityLimit'],
  ];
  return createDescriptions(limits.map(([subject, text]) => [t(subject), [t(text)]]));
}
