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

  const mark = createSelectionMark(list);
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
    mark();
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
  // The tabs have no size while the page is closed, and change width with the language.
  const observer = new ResizeObserver(mark);
  parts.forEach(({ button }) => observer.observe(button));
  return element;
}

/** Returns how to move the line of the row under the selected tab, from which it slides to the next one. */
function createSelectionMark(list: HTMLElement): () => void {
  return () => {
    const selected = list.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!selected?.offsetWidth) {
      return;
    }
    list.style.setProperty('--mark-x', `${selected.offsetLeft}px`);
    list.style.setProperty('--mark-width', `${selected.offsetWidth}px`);
    // The line appears in its place the first time: it only slides afterwards.
    requestAnimationFrame(() => list.classList.add('has-mark'));
  };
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
