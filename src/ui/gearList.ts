import { createElement, keepTranslated, type Text } from './dom';

/** A piece of gear in the list, under the heading of its group. */
export interface GearChoice {
  value: string;
  name: Text;
  group?: Text;
}

export interface GearList {
  element: HTMLElement;
  /** Shows the current choice, without calling `onChange`. */
  select: (value: string) => void;
}

/** All the pieces of a kind at once, as in the menu that creates the character of a game. */
export function createGearList(
  name: string,
  label: () => string,
  choices: readonly GearChoice[],
  onChange: (value: string) => void,
): GearList {
  const element = createElement('div', 'gear-list');
  element.setAttribute('role', 'radiogroup');
  keepTranslated(element, () => element.setAttribute('aria-label', label()));
  let heading: string | undefined;
  const radios = choices.map(({ value, name: text, group }) => {
    // Compared as texts: the functions that give them differ from one choice to the other.
    const title = typeof group === 'function' ? group() : group;
    if (group && title !== heading) {
      element.append(createElement('div', 'gear-group', group));
      heading = title;
    }
    const choice = createElement('label', 'gear-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = name;
    radio.autocomplete = 'off';
    radio.addEventListener('change', () => onChange(value));
    choice.append(radio, createElement('span', '', text));
    element.append(choice);
    return { value, radio };
  });
  return {
    element,
    select: (value) => {
      for (const choice of radios) {
        choice.radio.checked = choice.value === value;
      }
    },
  };
}
