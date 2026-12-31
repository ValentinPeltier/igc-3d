import type { WingModel } from './wings';

export type WingCategory = WingModel['category'];

/** From the first wings of a pilot to those of competition, then the ones that have no EN class. */
export const WING_CATEGORIES: readonly WingCategory[] = ['A', 'B', 'C', 'D', 'CCC', 'parakite', 'none'];

/** The makers whose name holds a space: the brand of the others is the first word of their wings. */
const LONG_BRANDS = ['Air Design', 'Little Cloud', 'Mac Para', 'Sky Paragliders', 'Triple Seven'];

/** What the list of wings shows. A null filter lets everything through. */
export interface WingFilter {
  query: string;
  category: WingCategory | null;
  brand: string | null;
}

/** The maker of a wing, from its name. */
export function findBrand(name: string): string {
  return LONG_BRANDS.find((brand) => name.startsWith(`${brand} `)) ?? name.split(' ')[0]!;
}

/** By maker, then from the easiest class, then by name, with "Rush 6" before "Rush 10". */
export function sortWings(wings: readonly WingModel[]): WingModel[] {
  const compare = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
  return [...wings].sort(
    (a, b) =>
      compare(findBrand(a.name), findBrand(b.name)) ||
      WING_CATEGORIES.indexOf(a.category) - WING_CATEGORIES.indexOf(b.category) ||
      compare(a.name, b.name),
  );
}

/** Without case nor accents, so that a search finds what is typed on any keyboard. */
export function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/**
 * Tells whether each word of a search is in a name, where spaces and hyphens may be left out: "xone" finds
 * "X-One".
 */
export function matchesText(name: string, query: string): boolean {
  const text = normalizeText(name);
  const joined = text.replace(/[\s-]+/g, '');
  return normalizeText(query)
    .split(/\s+/)
    .every((word) => text.includes(word) || joined.includes(word.replace(/-/g, '')));
}

/** Tells whether a wing passes all the filters. */
export function matchesWing(wing: WingModel, { query, category, brand }: WingFilter): boolean {
  if (category !== null && wing.category !== category) return false;
  if (brand !== null && findBrand(wing.name) !== brand) return false;
  return matchesText(wing.name, query);
}
