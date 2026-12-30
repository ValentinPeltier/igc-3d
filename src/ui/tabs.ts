import { createButton, createElement, type Text } from './dom';

/** A part of a page shown on its own. `action` is a button beside the tabs, about this part only. */
export interface Tab {
  name: string;
  label: Text;
  content: readonly HTMLElement[];
  action?: HTMLElement;
}

/** Creates a row of tabs with the part of the first one under it. `scroller` is what scrolls around them. */
export function createTabs(scroller: HTMLElement, tabs: readonly Tab[]): HTMLElement {
  const element = createElement('div', 'tabs');
  const bar = createElement('div', 'tabs-bar');
  const list = createElement('div', 'tabs-list');
  list.setAttribute('role', 'tablist');
  const parts = tabs.map((tab) => createPart(tab, () => select(tab.name)));

  const select = (name: string) => {
    for (const part of parts) {
      const isSelected = part.name === name;
      part.button.setAttribute('aria-selected', String(isSelected));
      part.button.tabIndex = isSelected ? 0 : -1;
      part.panel.hidden = !isSelected;
      if (part.action) {
        part.action.hidden = !isSelected;
      }
    }
    // Shows the start of the part. The bar stays at the top of the page once scrolled past.
    const hidden = bar.getBoundingClientRect().top - element.getBoundingClientRect().top;
    scroller.scrollTop -= Math.max(hidden, 0);
  };
  list.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const current = parts.findIndex(({ button }) => button === document.activeElement);
    if (step && current >= 0) {
      event.preventDefault();
      const next = parts[(current + step + parts.length) % parts.length]!;
      select(next.name);
      next.button.focus();
    }
  });

  list.append(...parts.map(({ button }) => button));
  bar.append(list, ...parts.flatMap(({ action }) => action ?? []));
  element.append(bar, ...parts.map(({ panel }) => panel));
  select(parts[0]!.name);
  return element;
}

function createPart({ name, label, content, action }: Tab, onClick: () => void) {
  const button = createButton('tab', label, onClick);
  const panel = createElement('div', 'tab-panel');
  button.id = `tab-${name}`;
  panel.id = `tab-panel-${name}`;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', button.id);
  panel.append(...content);
  return { name, button, panel, action };
}
