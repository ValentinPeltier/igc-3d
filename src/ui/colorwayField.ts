import type { Colorway, GearModel } from '../gear/colorways';
import { createElement, keepTranslated } from './dom';
import { createScrollRow } from './scrollRow';

export interface ColorwayField {
  element: HTMLElement;
  /** Shows the colorways of a model and the current one. */
  show: (model: GearModel, current: Colorway) => void;
}

/** A line of small drawings, one for each colorway that the maker sells. */
export function createColorwayField(
  kind: 'wing' | 'harness',
  label: () => string,
  onChange: (colorway: string) => void,
): ColorwayField {
  const element = createElement('div', 'settings-field colorways');
  element.setAttribute('role', 'radiogroup');
  keepTranslated(element, () => element.setAttribute('aria-label', label()));
  const text = createElement('span', 'settings-field-text', label);
  const chosen = createElement('small', 'settings-field-help');
  text.append(chosen);
  const { element: row, list: swatches, refresh } = createScrollRow('colorway-list');
  element.append(text, row);
  let shown: GearModel | undefined;

  const createSwatch = (colorway: Colorway) => {
    const choice = createElement('label', 'colorway');
    choice.title = colorway.name;
    const radio = createElement('input', 'settings-radio');
    radio.type = 'radio';
    radio.name = `${kind}-colorway`;
    radio.value = colorway.id;
    radio.autocomplete = 'off';
    radio.setAttribute('aria-label', colorway.name);
    radio.addEventListener('change', () => onChange(colorway.id));
    const drawing = createElement('span', `colorway-drawing is-${kind}`);
    drawColors(drawing, colorway);
    choice.append(radio, drawing);
    return choice;
  };

  return {
    element,
    show: (model, current) => {
      // Kept while the model stays, for the focus of the keyboard to stay too.
      if (model !== shown) {
        swatches.replaceChildren(...model.colorways.map(createSwatch));
        swatches.scrollLeft = 0;
        shown = model;
        refresh();
      }
      for (const radio of swatches.querySelectorAll('input')) {
        radio.checked = radio.value === current.id;
      }
      chosen.textContent = current.name;
    },
  };
}

/** The main color in the middle, the two next ones toward the tips. */
function drawColors(drawing: HTMLElement, { colors }: Colorway): void {
  const main = colors.wingUpper ?? colors.wingRear ?? Object.values(colors)[0]!;
  const [second = main, third = second] = [...new Set(Object.values(colors))].filter(
    (color) => color !== main,
  );
  drawing.style.setProperty('--main', main);
  drawing.style.setProperty('--second', second);
  drawing.style.setProperty('--third', third);
}
