import { describe, expect, it } from 'vitest';
import { findBrand, matchesText, matchesWing, normalizeText, sortWings, type WingFilter } from '../src/gear/wingSearch';
import { WING_MODELS, type WingModel } from '../src/gear/wings';

const wing = (name: string, category: WingModel['category'] = 'B'): WingModel => ({
  id: name,
  name,
  category,
  risers: '3-line',
  colorways: [],
});

const EVERY: WingFilter = { query: '', category: null, brand: null };
const matches = (name: string, query: string) => matchesWing(wing(name), { ...EVERY, query });

describe('search of the wings', () => {
  it('ignores case and accents', () => {
    expect(normalizeText('Éole Ïota')).toBe('eole iota');
    expect(matches('Advance Iota DLS', 'IÓTA')).toBe(true);
    expect(matches('Supair Éden', 'eden')).toBe(true);
  });

  it('wants every word, in any order', () => {
    expect(matches('Ozone Rush 6', '6 ozone')).toBe(true);
    expect(matches('Ozone Rush 6', 'ozone delta')).toBe(false);
  });

  it('does not ask for the spaces nor the hyphens', () => {
    expect(matches('Niviuk Icepeak X-One', 'xone')).toBe(true);
    expect(matches('Ozone Zeno 2', 'zeno2')).toBe(true);
    expect(matches('Niviuk Icepeak X-One', 'x-one')).toBe(true);
  });

  it('lets everything through when empty', () => {
    expect(matches('Phi Sola', '   ')).toBe(true);
  });

  it('combines the search with the category and the brand', () => {
    const filter: WingFilter = { query: 'rush', category: 'B', brand: 'Ozone' };
    expect(matchesWing(wing('Ozone Rush 6'), filter)).toBe(true);
    expect(matchesWing(wing('Ozone Rush 6', 'C'), filter)).toBe(false);
    expect(matchesWing(wing('BGD Rush'), filter)).toBe(false);
  });
});

describe('brands of the wings', () => {
  it('narrows the list of brands as the search of the wings does', () => {
    expect(['Air Design', 'Advance', 'Skywalk'].filter((brand) => matchesText(brand, 'airde'))).toEqual(['Air Design']);
    expect(matchesText('Éole', 'EOL')).toBe(true);
  });

  it('takes the first word, or the whole name of the maker', () => {
    expect(findBrand('Gin Bolero 8')).toBe('Gin');
    expect(findBrand('Sky Paragliders Kea')).toBe('Sky Paragliders');
  });

  it('orders by brand, then by class, then by number', () => {
    const sorted = sortWings([
      wing('Ozone Zeno', 'D'),
      wing('Ozone Rush 10'),
      wing('Advance Iota'),
      wing('Ozone Rush 6'),
      wing('Ozone Moxie', 'A'),
    ]);
    expect(sorted.map(({ name }) => name)).toEqual([
      'Advance Iota',
      'Ozone Moxie',
      'Ozone Rush 6',
      'Ozone Rush 10',
      'Ozone Zeno',
    ]);
  });

  it('finds each wing of the site by its own name', () => {
    for (const model of WING_MODELS) {
      expect(matchesWing(model, { ...EVERY, query: model.name, brand: findBrand(model.name) })).toBe(true);
    }
  });
});
