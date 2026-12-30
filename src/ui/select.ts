import { createButton, createElement, keepTranslated, setLabel } from './dom';

/** Space kept between the list, its button and the edges of the screen, in pixels. */
const LIST_GAP = 8;

/** A value that the user can choose, with its name in the current language. */
export type SelectChoice<T> = readonly [value: T, text: () => string];

export interface Select<T> {
  /** The button that opens the list, then the list. */
  elements: [HTMLButtonElement, HTMLElement];
  /** Shows the current value, without calling `onChange`. */
  select: (value: T) => void;
}

/** Creates a button that opens a list of choices above it, drawn like the rest of the site in every browser. */
export function createSelect<T>(
  className: string,
  label: () => string,
  choices: readonly SelectChoice<T>[],
  onChange: (value: T) => void,
): Select<T> {
  const button = createButton(className, '', () => undefined);
  const list = createElement('div', 'select-list');
  list.popover = 'auto';
  list.setAttribute('role', 'listbox');
  keepTranslated(list, () => list.setAttribute('aria-label', label()));
  // The browser then opens and closes the list, also when the user presses elsewhere.
  button.popoverTargetElement = list;
  button.setAttribute('aria-haspopup', 'listbox');

  const options = choices.map(([value, text]) => {
    const option = createButton('select-option', text, () => {
      list.hidePopover();
      select(value);
      onChange(value);
    });
    option.setAttribute('role', 'option');
    return option;
  });
  list.append(...options);

  const select = (value: T) => {
    choices.forEach(([choice, text], index) => {
      options[index]!.setAttribute('aria-selected', String(choice === value));
      if (choice === value) {
        setLabel(button, () => `${label()}, ${text()}`);
      }
    });
  };
  list.addEventListener('beforetoggle', (event) => {
    if (event.newState === 'open') {
      // Once the list has a size, and before it is seen.
      requestAnimationFrame(() => {
        placeAbove(list, button);
        const selected = options.find((option) => option.ariaSelected === 'true');
        (selected ?? options[0])?.focus();
      });
    }
  });
  list.addEventListener('keydown', (event) => moveFocus(event, options));
  window.addEventListener('resize', () => list.matches(':popover-open') && list.hidePopover());
  return { elements: [button, list], select };
}

/** Centers the list on its button, inside the screen. */
function placeAbove(list: HTMLElement, button: HTMLElement): void {
  const { left, top, width } = button.getBoundingClientRect();
  list.style.bottom = `${window.innerHeight - top + LIST_GAP}px`;
  list.style.maxHeight = `${top - 2 * LIST_GAP}px`;
  const furthest = document.documentElement.clientWidth - list.offsetWidth - LIST_GAP;
  const centered = left + (width - list.offsetWidth) / 2;
  list.style.left = `${Math.max(Math.min(centered, furthest), LIST_GAP)}px`;
}

function moveFocus(event: KeyboardEvent, options: readonly HTMLButtonElement[]): void {
  const current = options.findIndex((option) => option === document.activeElement);
  const last = options.length - 1;
  const next = {
    ArrowUp: Math.max(current - 1, 0),
    ArrowDown: Math.min(current + 1, last),
    Home: 0,
    End: last,
  }[event.key];
  // The space bar chooses here, instead of starting the flight.
  event.stopPropagation();
  if (next !== undefined) {
    event.preventDefault();
    options[next]?.focus();
  }
}
