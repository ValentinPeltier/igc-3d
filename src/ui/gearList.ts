import { createElement, keepTranslated, type Text } from './dom';

/** A piece of gear in the list, under the heading of its group. */
export interface GearChoice {
  value: string;
  name: Text;
  group?: Text;
  /** A short word beside the name. */
  detail?: Text;
}

export interface GearList {
  element: HTMLElement;
  /** Shows the current choice, without calling `onChange`. */
  select: (value: string) => void;
  /** Shows only the choices that pass, under the headings that still have some. */
  filter: (isShown: (value: string) => boolean) => void;
  /** Scrolls to a choice and gives it the focus. */
  reveal: (value: string) => void;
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
  let headingElement: HTMLElement | undefined;
  const radios = choices.map(({ value, name: text, group, detail }) => {
    // Compared as texts: the functions that give them differ from one choice to the other.
    const title = typeof group === 'function' ? group() : group;
    if (group && title !== heading) {
      headingElement = createElement('div', 'gear-group', group);
      element.append(headingElement);
      heading = title;
    }
    const choice = createElement('label', 'gear-choice');
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = name;
    radio.autocomplete = 'off';
    radio.addEventListener('change', () => onChange(value));
    choice.append(radio, createElement('span', '', text));
    if (detail) {
      choice.append(createElement('small', 'gear-detail', detail));
    }
    element.append(choice);
    return { value, radio, choice, heading: group ? headingElement : undefined };
  });
  return {
    element,
    select: (value) => {
      for (const choice of radios) {
        choice.radio.checked = choice.value === value;
      }
    },
    filter: (isShown) => {
      const shownHeadings = new Set<HTMLElement>();
      for (const { value, choice, heading } of radios) {
        choice.hidden = !isShown(value);
        if (heading && !choice.hidden) {
          shownHeadings.add(heading);
        }
      }
      for (const { heading } of radios) {
        if (heading) {
          heading.hidden = !shownHeadings.has(heading);
        }
      }
    },
    reveal: (value) => {
      const found = radios.find((choice) => choice.value === value);
      found?.choice.scrollIntoView({ block: 'center' });
      found?.radio.focus({ preventScroll: true });
    },
  };
}
