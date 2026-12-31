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
import { createButton, createElement, keepTranslated, setText } from './dom';
import { createGearList, type GearList } from './gearList';

const ALL = 'all';

interface Filters {
  element: HTMLElement;
  get: () => WingFilter;
  set: (filter: WingFilter) => void;
  /** Writes how many wings are shown, and how many each brand would show. Returns the first number. */
  count: () => number;
}

/**
 * The wing and its colorway. The list is long: a search and two filters narrow it, and it starts on the class
 * of the chosen wing.
 */
export function createWingPicker(store: SettingsStore): { element: HTMLElement; refresh: () => void } {
  const wings = sortWings(WING_MODELS);
  let shownId: string | undefined;
  const list = createWingList(wings, (wingId) => {
    shownId = wingId;
    element.closest('.gear-stage')?.classList.remove('is-searching');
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

  const colorways = createColorwayField(
    'wing',
    () => t('settings.wingColorway'),
    (wingColorway) => store.update({ wingColorway }),
  );
  const chosen = createChosenWing(() => {
    const { id, category } = findWing(store.get().wingId);
    filters.set({ query: '', brand: null, category });
    list.reveal(id);
  });
  const element = createElement('div', 'gear-set wing-picker');
  element.append(chosen.element, colorways.element, filters.element, empty, unfiltered, list.element);
  onLanguageChange(apply);

  return {
    element,
    refresh: () => {
      const { wingId, wingColorway } = store.get();
      const wing = findWing(wingId);
      list.select(wing.id);
      colorways.show(wing, findColorway(wing, wingColorway));
      chosen.show(wing);
      // Changed from elsewhere, as by a reset or an import: the list follows.
      if (shownId !== wing.id) {
        shownId = wing.id;
        filters.set({ query: '', brand: null, category: wing.category });
      }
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

/** The name of the chosen wing, which the filters may hide from the list. */
function createChosenWing(onShow: () => void) {
  const element = createElement('div', 'wing-chosen');
  const name = createElement('strong', 'wing-chosen-name');
  element.append(name, createButton('wing-show', () => t('settings.showInList'), onShow));
  return { element, show: (wing: WingModel) => setText(name, wing.name) };
}

function createSearch(onInput: () => void): HTMLInputElement {
  const search = createElement('input', 'wing-search');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.enterKeyHint = 'search';
  keepTranslated(search, () => {
    search.placeholder = t('settings.wingSearch');
    search.setAttribute('aria-label', t('settings.wingSearch'));
  });
  search.addEventListener('input', onInput);
  search.addEventListener('focus', () => {
    search.closest('.gear-stage')?.classList.add('is-searching');
    search.scrollIntoView({ block: 'start' });
  });
  search.addEventListener('keydown', (event) => {
    // Enter puts the keyboard of the phone away. Escape empties the search before it closes the page.
    if (event.key === 'Enter') search.blur();
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      search.value = '';
      onInput();
    }
  });
  return search;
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
      () => (value === ALL ? t('settings.allCategories') : nameCategory(value as WingCategory)),
    ]),
    (value) => {
      category = value === ALL ? null : value;
      onChange();
    },
  );
  categories.element.classList.add('wing-categories');
  const brand = createBrandSelect(brands, onChange);
  const total = createElement('output', 'wing-count');
  const row = createElement('div', 'wing-brand-row');
  row.append(brand, total);
  const element = createElement('div', 'wing-filters');
  element.append(search, categories.element, row);

  const get = (): WingFilter => ({
    query: search.value,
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
      search.value = filter.query;
      category = filter.category;
      categories.select(category ?? ALL);
      brand.value = filter.brand ?? ALL;
      onChange();
    },
    count,
  };
}
