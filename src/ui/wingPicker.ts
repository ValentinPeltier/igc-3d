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
import { createButton, createElement, createIconButton, keepTranslated, setText } from './dom';
import { createGearList, type GearList } from './gearList';
import { createIcon } from './icons';

const ALL = 'all';

interface Filters {
  element: HTMLElement;
  get: () => WingFilter;
  set: (filter: WingFilter) => void;
  /** Writes how many wings are shown, and how many each brand would show. Returns the first number. */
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
  const unfiltered = createButton('wing-unfiltered', '', () => {
    filters.set({ ...filters.get(), category: null, brand: null });
  });
  const empty = createElement('p', 'wing-empty', () => t('settings.noWing'));
  const filters = createFilters(wings, () => apply());
  const apply = () => {
    const filter = filters.get();
    list.filter((id) => matchesWing(findWing(id), filter));
    const count = filters.count();
    const matching = wings.filter((wing) => matchesWing(wing, { ...filter, category: null, brand: null })).length;
    empty.hidden = count > 0;
    list.element.hidden = count === 0;
    // Also offered when a search finds some wings here and others behind the filters.
    unfiltered.hidden = matching === count || (count > 0 && !filter.query.trim());
    setText(unfiltered, t('settings.showUnfiltered', { count: matching }));
  };

  const show = createIconButton('list', () => t('settings.showInList'), () => {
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
  element.append(colorways.element, filters.element, empty, unfiltered, list.element);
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
  search.addEventListener('focus', () => {
    search.closest('.gear-stage')?.classList.add('is-searching');
    element.scrollIntoView({ block: 'start' });
  });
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

/** The native list of the browser: a long one is easier to scroll in it than in one of the site. */
function createBrandSelect(brands: readonly string[], onChange: () => void): HTMLSelectElement {
  const select = createElement('select', 'wing-brand');
  select.autocomplete = 'off';
  keepTranslated(select, () => select.setAttribute('aria-label', t('settings.wingBrand')));
  select.append(new Option('', ALL), ...brands.map((brand) => new Option(brand, brand)));
  select.addEventListener('change', onChange);
  return select;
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
      // The letter alone, for all of them to fit on one line.
      () => {
        if (value === ALL) return t('settings.allCategories');
        return value === 'parakite' ? t('settings.parakites') : value;
      },
    ]),
    (value) => {
      category = value === ALL ? null : value;
      onChange();
    },
  );
  categories.element.classList.add('wing-categories');
  const brand = createBrandSelect(brands, onChange);
  const total = createElement('output', 'wing-count');
  const picker = createElement('div', 'wing-brand-box');
  picker.append(brand, createIcon('chevron'));
  const row = createElement('div', 'wing-brand-row');
  row.append(picker, total);
  const element = createElement('div', 'wing-filters');
  element.append(search.element, categories.element, row);

  const get = (): WingFilter => ({
    query: search.value(),
    category,
    brand: brand.value === ALL ? null : brand.value,
  });
  const count = () => {
    const filter = get();
    const found = wings.filter((wing) => matchesWing(wing, { ...filter, brand: null }));
    const [every, ...options] = brand.options;
    every!.text = t('settings.allBrands');
    for (const option of options) {
      const number = found.filter(({ name }) => findBrand(name) === option.value).length;
      option.text = `${option.value} (${number})`;
    }
    const shown = filter.brand === null ? found.length : found.filter(({ name }) => findBrand(name) === filter.brand).length;
    setText(total, shown === 1 ? t('settings.oneWing') : t('settings.wingCount', { count: shown }));
    return shown;
  };
  return {
    element,
    get,
    set: (filter) => {
      search.setValue(filter.query);
      category = filter.category;
      categories.select(category ?? ALL);
      brand.value = filter.brand ?? ALL;
      onChange();
    },
    count,
  };
}
