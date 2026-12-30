import { onLanguageChange } from '../i18n';
import { createButton, createElement, type Text } from './dom';
import { createScrollRow } from './scrollRow';

/** A part of a page shown on its own. `action` is a button beside the tabs, about this part only. */
export interface Tab {
  name: string;
  label: Text;
  content: readonly HTMLElement[];
  action?: HTMLElement;
}

/** Creates a row of tabs with the part of the first one under it. Only the parts scroll, under the row. */
export function createTabs(tabs: readonly Tab[]): HTMLElement {
  const element = createElement('div', 'tabs');
  const bar = createElement('div', 'tabs-bar');
  const body = createElement('div', 'tabs-body');
  const row = createScrollRow('tabs-list');
  const { list } = row;
  list.setAttribute('role', 'tablist');
  const parts = tabs.map((tab) =>
    createPart(tab, () => {
      select(tab.name);
      // A tab half out of sight comes into view.
      list.querySelector(`#tab-${tab.name}`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }),
  );
  // The names change width with the language, which the size of the row does not tell.
  onLanguageChange(() => requestAnimationFrame(row.refresh));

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
    // Shows the start of the part.
    body.scrollTop = 0;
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
  bar.append(row.element, ...parts.flatMap(({ action }) => action ?? []));
  body.append(...parts.map(({ panel }) => panel));
  element.append(bar, body);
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
