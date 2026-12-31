import type { Audience } from '../audience';
import { t } from '../i18n';
import { createElement } from './dom';
import { createSection } from './page';

/** What the audience measurement sends, and the switch to accept it or to withdraw. */
export function createAudienceSection(audience: Audience, choose: (isAccepted: boolean) => void): HTMLElement {
  const input = createElement('input', 'settings-switch');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.addEventListener('change', () => choose(input.checked));
  const field = createElement('label', 'settings-field');
  field.append(createElement('span', 'settings-field-text', () => t('about.audienceSwitch')), input);
  const reload = createElement('p', 'about-note', () => t('about.audienceReload'));
  reload.setAttribute('role', 'status');
  const refresh = () => {
    input.checked = audience.getChoice() === true;
    reload.hidden = !audience.stopsAtNextLoad();
  };
  audience.onChange(refresh);
  refresh();
  const content = createElement('div', 'about-introduction');
  content.append(createElement('p', 'about-text', () => t('about.audienceText')), field, reload);
  return createSection(() => t('about.audienceTitle'), [content]);
}
