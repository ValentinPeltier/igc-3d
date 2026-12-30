import { createElement, keepTranslated, type Text } from './dom';

/** Creates a line where the user picks one of a few choices, all visible. */
export function createChoiceField<T extends string>(
  name: string,
  label: () => string,
  options: readonly (readonly [value: T, text: Text])[],
  onChange: (value: T) => void,
) {
  const element = createElement('div', 'settings-field');
  element.setAttribute('role', 'radiogroup');
  keepTranslated(element, () => element.setAttribute('aria-label', label()));
  const choices = createElement('div', 'settings-choices');
  const radios = options.map(([value, text]) => {
    const choice = createElement('label', 'settings-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = name;
    // Without this, Firefox restores the previous choice when the user loads the page again.
    radio.autocomplete = 'off';
    radio.addEventListener('change', () => onChange(value));
    choice.append(radio, createElement('span', '', text));
    choices.append(choice);
    return { value, radio };
  });
  element.append(createElement('span', 'settings-field-text', label), choices);
  return {
    element,
    select: (selected: T) => {
      for (const { value, radio } of radios) {
        radio.checked = value === selected;
      }
    },
  };
}
