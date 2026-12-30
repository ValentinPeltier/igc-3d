import { SKIN_TONES } from '../config';
import { t } from '../i18n';
import { createElement, keepTranslated } from './dom';

export interface SkinField {
  element: HTMLElement;
  /** Shows the current skin, without calling `onChange`. */
  select: (tone: string) => void;
}

/** A line of skins to choose from: unlike the clothes, not any color. */
export function createSkinField(onChange: (tone: string) => void): SkinField {
  const element = createElement('div', 'settings-field');
  element.setAttribute('role', 'radiogroup');
  keepTranslated(element, () => element.setAttribute('aria-label', t('settings.skinColor')));
  const list = createElement('div', 'skin-list');
  element.append(createElement('span', 'settings-field-text', () => t('settings.skinColor')), list);
  const radios = SKIN_TONES.map((tone, index) => {
    const choice = createElement('label', 'skin-tone');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = 'skin';
    radio.autocomplete = 'off';
    const name = () => t('settings.skinTone', { number: index + 1, count: SKIN_TONES.length });
    keepTranslated(radio, () => radio.setAttribute('aria-label', name()));
    radio.addEventListener('change', () => onChange(tone));
    const drawing = createElement('span', 'skin-drawing');
    drawing.style.background = tone;
    choice.append(radio, drawing);
    list.append(choice);
    return { tone, radio };
  });
  return {
    element,
    select: (current) => {
      for (const { tone, radio } of radios) {
        radio.checked = tone === current;
      }
    },
  };
}
