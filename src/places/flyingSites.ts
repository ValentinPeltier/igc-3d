import { FLYING_SITES_URL } from '../config';
import type { Place, PlaceKind } from './places';

/** What the list of the French federation holds, for what is used here. */
export interface FlyingSiteList {
  features: {
    geometry: { coordinates: [longitude: number, latitude: number] };
    properties: {
      toponym: string;
      status: string;
      possible_usages_text?: string | null;
      flying_functions_text?: string | null;
      altitude?: number | null;
    };
  }[];
}

const FUNCTIONS: Record<string, PlaceKind | undefined> = {
  décollage: 'takeoff',
  atterrissage: 'landing',
};
const FORBIDDEN_STATUS = 'interdit';

/** Keeps the take-offs and landings where a paraglider may fly. A field can be both. */
export function toFlyingSites({ features }: FlyingSiteList): Place[] {
  return features.flatMap(({ geometry, properties }) => {
    const { toponym, status, altitude, possible_usages_text: usages } = properties;
    if (status === FORBIDDEN_STATUS || !usages?.includes('parapente')) {
      return [];
    }
    const [longitude, latitude] = geometry.coordinates;
    return (properties.flying_functions_text?.split(';') ?? []).flatMap((use) => {
      const kind = FUNCTIONS[use];
      return kind
        ? [{ name: tidyName(toponym), kind, longitude, latitude, altitude: altitude ?? null, rank: null }]
        : [];
    });
  });
}

const SMALL_WORDS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'd', 'l', 'en', 'sur', 'sous', 'au', 'aux']);

/** Many names of the list are in capitals, in part or whole, which is hard to read on a map. */
export function tidyName(name: string): string {
  // A remark in brackets would make the label much wider than the screen of a phone.
  const short = name.replace(/\s*\([^)]*\)?/g, '').trim();
  return short.replace(/\p{Lu}{2,}|(?<![\p{L}])\p{Lu}(?=['’])/gu, (word, index: number) => {
    const lower = word.toLocaleLowerCase('fr');
    return index > 0 && SMALL_WORDS.has(lower) ? lower : word.charAt(0) + lower.slice(1);
  });
}

let list: Promise<Place[]> | null = null;

/** Loads the whole list once: no position is sent to the service. */
export function loadFlyingSites(): Promise<Place[]> {
  list ??= fetch(FLYING_SITES_URL)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Flying sites: ${response.status}`);
      }
      return toFlyingSites((await response.json()) as FlyingSiteList);
    })
    .catch((error: unknown) => {
      // A failed request must be tried again the next time.
      list = null;
      throw error;
    });
  return list;
}
