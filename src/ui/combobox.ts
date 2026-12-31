import { matchesText } from '../gear/wingSearch';
import { createElement, createIconButton, keepTranslated } from './dom';
import { createIcon } from './icons';

export interface ComboboxTexts {
  label: () => string;
  /** The choice of no value, always first in the list. */
  all: () => string;
  none: () => string;
  clear: () => string;
}

export interface Combobox {
  element: HTMLElement;
  /** The chosen option, or null for all of them. */
  value: () => string | null;
  /** Shows a value, without calling `onChange`. */
  select: (value: string | null) => void;
}

/**
 * A field where the user types to narrow a long list, or picks in it, as the ARIA combobox. Drawn here: the
 * lists of `datalist` differ too much between browsers, and some phones show none.
 */
export function createCombobox(
  name: string,
  texts: ComboboxTexts,
  options: readonly string[],
  onChange: () => void,
): Combobox {
  const element = createElement('div', 'combobox');
  const input = createInput(name, texts.label, texts.all);
  const list = createElement('div', 'combobox-list');
  list.id = `${name}-list`;
  list.setAttribute('role', 'listbox');
  keepTranslated(list, () => list.setAttribute('aria-label', texts.label()));
  const empty = createElement('p', 'combobox-empty', texts.none);
  let chosen: string | null = null;
  let shown: HTMLElement[] = [];
  let active: HTMLElement | undefined;

  const createOption = (value: string | null, index: number) => {
    const option = createElement('div', 'combobox-option', value ?? texts.all);
    option.id = `${name}-option-${index}`;
    option.setAttribute('role', 'option');
    option.addEventListener('click', () => choose(value));
    return { value, option };
  };
  const items = [null, ...options].map(createOption);

  const activate = (option: HTMLElement | undefined) => {
    active?.classList.remove('is-active');
    active = option;
    active?.classList.add('is-active');
    active?.scrollIntoView({ block: 'nearest' });
    if (active) {
      input.setAttribute('aria-activedescendant', active.id);
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };
  const narrow = (query: string) => {
    for (const { value, option } of items) {
      // The choice of all stays, to be found again whatever is typed.
      option.hidden = value !== null && !matchesText(value, query);
    }
    shown = items.flatMap(({ option }) => (option.hidden ? [] : option));
    empty.hidden = shown.length > 1;
    // What Enter takes: the first match of what is typed, else the current choice.
    activate(query.trim() ? shown[1] : items.find(({ value }) => value === chosen)?.option);
  };
  const open = (query = '') => {
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    narrow(query);
  };
  const show = (value: string | null) => {
    chosen = value;
    input.value = value ?? '';
    clear.hidden = value === null;
    for (const item of items) {
      item.option.setAttribute('aria-selected', String(item.value === value));
    }
  };
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    activate(undefined);
    show(chosen);
  };
  const choose = (value: string | null) => {
    chosen = value;
    close();
    // Puts the keyboard of a phone away, to show what the choice gives.
    if (matchMedia('(pointer: coarse)').matches) input.blur();
    onChange();
  };

  const clear = createIconButton('close', texts.clear, () => choose(null));
  clear.classList.add('combobox-clear');
  const toggle = createElement('button', 'combobox-toggle');
  toggle.type = 'button';
  // The field itself opens the list for the keyboard and the screen readers.
  toggle.tabIndex = -1;
  toggle.setAttribute('aria-hidden', 'true');
  toggle.append(createIcon('chevron'));
  toggle.addEventListener('click', () => {
    if (!list.hidden) {
      close();
    } else {
      input.focus();
      open();
    }
  });

  input.setAttribute('aria-controls', list.id);
  input.addEventListener('focus', () => {
    input.select();
    open();
  });
  input.addEventListener('click', () => list.hidden && open());
  input.addEventListener('input', () => open(input.value));
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      if (list.hidden) {
        open();
        return;
      }
      const index = active ? shown.indexOf(active) : step > 0 ? -1 : 0;
      activate(shown[(index + step + shown.length) % shown.length]);
    } else if (event.key === 'Enter' && !list.hidden) {
      event.preventDefault();
      const item = items.find(({ option }) => option === active);
      if (item) choose(item.value);
    } else if (event.key === 'Escape' && !list.hidden) {
      // Closes the list before the page.
      event.preventDefault();
      close();
    }
  });
  // A press in the list or on a button must not take the focus from the field, which would close the list.
  for (const part of [list, toggle, clear]) {
    part.addEventListener('mousedown', (event) => event.preventDefault());
  }

  list.append(...items.map(({ option }) => option), empty);
  element.append(input, clear, toggle, list);
  close();
  return {
    element,
    value: () => chosen,
    select: show,
  };
}

function createInput(name: string, label: () => string, placeholder: () => string): HTMLInputElement {
  const input = createElement('input', 'combobox-input');
  input.name = name;
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.enterKeyHint = 'done';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  keepTranslated(input, () => {
    input.placeholder = placeholder();
    input.setAttribute('aria-label', label());
  });
  return input;
}
