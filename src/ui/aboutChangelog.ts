import { formatDate, type MessageKey, t } from '../i18n';
import { createElement } from './dom';
import { createSection } from './page';

interface Release {
  /** Day it went online, as `YYYY-MM-DD`. */
  date: string;
  changes: MessageKey[];
}

/** The newest first. Written by hand each time the production branch moves forward. */
const RELEASES: Release[] = [
  {
    date: '2026-12-31',
    changes: ['about.changes.share'],
  },
  {
    date: '2026-12-30',
    changes: [
      'about.changes.replay',
      'about.changes.cameras',
      'about.changes.profile',
      'about.changes.statistics',
      'about.changes.places',
      'about.changes.sky',
      'about.changes.track',
      'about.changes.gear',
      'about.changes.video',
      'about.changes.settings',
      'about.changes.install',
    ],
  },
];

/** Lists what changed on the site, under the date of each release. */
export function describeChangelog(): HTMLElement[] {
  return RELEASES.map(({ date, changes }) => {
    const list = createElement('ul', 'about-changes');
    list.append(...changes.map((change) => createElement('li', 'about-text', t(change))));
    // At noon, so that no time zone moves it to another day.
    return createSection(formatDate(Date.parse(`${date}T12:00:00Z`)), [list]);
  });
}
