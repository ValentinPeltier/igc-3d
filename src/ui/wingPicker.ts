import { findColorway, findWing } from '../gear/outfit';
import {
  findBrand,
  matchesWing,
  sortWings,
  WING_CATEGORIES,
  type WingCategory,
  type WingFilter,
} from '../gear/wingSearch';
import { WING_MODELS, type WingModel } from '../gear/wings';
import { onLanguageChange, t } from '../i18n';
import type { SettingsStore } from '../settings';
import { createChoiceField } from './choiceField';
import { createColorwayField } from './colorwayField';
import { createCombobox } from './combobox';
import { createElement, createIconButton, keepTranslated, setText } from './dom';
import { createGearList, type GearList } from './gearList';
import { createIcon } from './icons';

const ALL = 'all';

interface Filters {
  element: HTMLElement;
  /** How many wings pass the filters: the title of the list. */
  total: HTMLElement;
  get: () => WingFilter;
  set: (filter: WingFilter) => void;
  /** Writes how many wings are shown, and returns that number. */
  count: () => number;
}

const NO_FILTER: WingFilter = { query: '', category: null, brand: null };

export interface WingPicker {
  element: HTMLElement;
  refresh: () => void;
  /** Shows all the wings again, as each time the settings open. */
  reset: () => void;
}

/** The wing and its colorway. The list is long: a search and two filters narrow it. */
export function createWingPicker(store: SettingsStore): WingPicker {
  const wings = sortWings(WING_MODELS);
  const stopSearching = () => element.closest('.gear-stage')?.classList.remove('is-searching');
  const list = createWingList(wings, (wingId) => {
    stopSearching();
    store.update({ wingId, wingColorway: findWing(wingId).colorways[0]!.id });
  });
  const empty = createElement('p', 'wing-empty', () => t('settings.noWing'));
  const filters = createFilters(wings, () => apply());
  const apply = () => {
    const filter = filters.get();
    list.filter((id) => matchesWing(findWing(id), filter));
    const count = filters.count();
    empty.hidden = count > 0;
    list.element.hidden = count === 0;
  };

  const show = createIconButton('arrowDown', () => t('settings.showInList'), () => {
    filters.set(NO_FILTER);
    list.reveal(findWing(store.get().wingId).id);
  });
  show.classList.add('wing-show');
  const colorways = createColorwayField(
    'wing',
    () => t('settings.wingColorway'),
    (wingColorway) => store.update({ wingColorway }),
    show,
  );
  const element = createElement('div', 'gear-set wing-picker');
  element.append(colorways.element, filters.element, filters.total, empty, list.element);
  onLanguageChange(apply);
  filters.set(NO_FILTER);

  return {
    element,
    refresh: () => {
      const { wingId, wingColorway } = store.get();
      const wing = findWing(wingId);
      list.select(wing.id);
      colorways.show(wing, findColorway(wing, wingColorway));
    },
    reset: () => {
      stopSearching();
      filters.set(NO_FILTER);
    },
  };
}

/** CCC is a class of the FAI, not of the EN standard. */
function nameCategory(category: WingCategory): string {
  if (category === 'parakite') return t('settings.parakites');
  if (category === 'none') return t('settings.noClassDetail');
  return category === 'CCC' ? category : `EN ${category}`;
}

function createWingList(wings: readonly WingModel[], onChange: (wingId: string) => void): GearList {
  return createGearList(
    'wing',
    () => t('settings.wing'),
    wings.map(({ id, name, category }) => ({
      value: id,
      name,
      group: findBrand(name),
      detail: () => nameCategory(category),
    })),
    onChange,
  );
}

/** Brings a field to the top, for what it gives to show over the keyboard of a phone. */
function showAtTop(field: HTMLElement): void {
  field.closest('.gear-stage')?.classList.add('is-searching');
  field.scrollIntoView({ block: 'start' });
}

/** A field with its symbol, and a button to empty it once something is typed. */
function createSearch(onInput: () => void) {
  const element = createElement('div', 'wing-search-box');
  const search = createElement('input', 'wing-search');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.enterKeyHint = 'search';
  keepTranslated(search, () => {
    search.placeholder = t('settings.wingSearch');
    search.setAttribute('aria-label', t('settings.wingSearch'));
  });
  const clear = createIconButton('close', () => t('settings.clearSearch'), () => {
    setValue('');
    onInput();
    search.focus();
  });
  clear.classList.add('wing-search-clear');
  const setValue = (value: string) => {
    search.value = value;
    clear.hidden = !value;
  };
  search.addEventListener('input', () => {
    clear.hidden = !search.value;
    onInput();
  });
  search.addEventListener('focus', () => showAtTop(element));
  search.addEventListener('keydown', (event) => {
    // Enter puts the keyboard of the phone away. Escape empties the search before it closes the page.
    if (event.key === 'Enter') search.blur();
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      setValue('');
      onInput();
    }
  });
  element.append(createIcon('search'), search, clear);
  return { element, value: () => search.value, setValue };
}

function createFilters(wings: readonly WingModel[], onChange: () => void): Filters {
  const brands = [...new Set(wings.map(({ name }) => findBrand(name)))];
  let category: WingCategory | null = null;
  const search = createSearch(onChange);
  const categories = createChoiceField<WingCategory | typeof ALL>(
    'wing-category',
    () => t('settings.wingCategory'),
    [ALL, ...WING_CATEGORIES].map((value) => [
      value as WingCategory | typeof ALL,
      // The letter alone, to take little room.
      () => {
        if (value === ALL) return t('settings.allCategories');
        if (value === 'none') return t('settings.noClass');
        return value === 'parakite' ? t('settings.parakites') : value;
      },
    ]),
    (value) => {
      category = value === ALL ? null : value;
      onChange();
    },
  );
  categories.element.classList.add('wing-categories');
  const brand = createCombobox(
    'wing-brand',
    {
      label: () => t('settings.wingBrand'),
      all: () => t('settings.allBrands'),
      none: () => t('settings.noBrand'),
      clear: () => t('settings.clearBrand'),
    },
    brands,
    onChange,
  );
  brand.element.addEventListener('focusin', () => showAtTop(brand.element));
  const total = createElement('output', 'wing-count');
  const element = createElement('div', 'wing-filters');
  element.append(search.element, categories.element, brand.element);

  const get = (): WingFilter => ({
    query: search.value(),
    category,
    brand: brand.value(),
  });
  const count = () => {
    const filter = get();
    const shown = wings.filter((wing) => matchesWing(wing, filter)).length;
    setText(total, shown === 1 ? t('settings.oneWing') : t('settings.wingCount', { count: shown }));
    return shown;
  };
  return {
    element,
    total,
    get,
    set: (filter) => {
      search.setValue(filter.query);
      category = filter.category;
      categories.select(category ?? ALL);
      brand.select(filter.brand);
      onChange();
    },
    count,
  };
}
