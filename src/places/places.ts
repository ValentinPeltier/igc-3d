import { PLACE_REACH_M } from '../config';
import type { TilePoint } from './vectorTile';

export type PlaceKind =
  | 'peak'
  | 'pass'
  | 'city'
  | 'town'
  | 'village'
  | 'hamlet'
  | 'lake'
  | 'takeoff'
  | 'landing';

/** The kinds as the user chooses them in the settings. */
export interface PlaceChoices {
  showsPeaks: boolean;
  showsPasses: boolean;
  showsTowns: boolean;
  showsLakes: boolean;
  showsTakeoffs: boolean;
  showsLandings: boolean;
}

const CHOICE_OF_KIND: Record<PlaceKind, keyof PlaceChoices> = {
  peak: 'showsPeaks',
  pass: 'showsPasses',
  city: 'showsTowns',
  town: 'showsTowns',
  village: 'showsTowns',
  hamlet: 'showsTowns',
  lake: 'showsLakes',
  takeoff: 'showsTakeoffs',
  landing: 'showsLandings',
};

/** Tells whether the user wants the name of this place. */
export function isChosen({ kind }: Pick<Place, 'kind'>, choices: PlaceChoices): boolean {
  return choices[CHOICE_OF_KIND[kind]];
}

/** A place with a name on the map. */
export interface Place {
  name: string;
  kind: PlaceKind;
  longitude: number;
  latitude: number;
  /** Null when the map data does not give it. */
  altitude: number | null;
  /**
   * Importance among the neighbours on a map of the whole region, 1 being the first. Null when the
   * place only shows on a detailed map.
   */
  rank: number | null;
}

export interface TileAddress {
  level: number;
  x: number;
  y: number;
}

/** Layers of the OpenMapTiles schema that hold places. */
export const PLACE_LAYERS: ReadonlySet<string> = new Set(['mountain_peak', 'place', 'water_name']);

const KINDS: Record<string, PlaceKind | undefined> = {
  'mountain_peak/peak': 'peak',
  'mountain_peak/volcano': 'peak',
  'mountain_peak/saddle': 'pass',
  'place/city': 'city',
  'place/town': 'town',
  'place/village': 'village',
  'place/hamlet': 'hamlet',
  'water_name/lake': 'lake',
};
/** Farthest distance between two copies of a place, in degrees. A lake has a name in each tile. */
const SAME_PLACE_DEG = 0.01;
const SAME_LAKE_DEG = 0.5;

/** Finds the tiles around a position: the one that contains it, and `radius` tiles on each side. */
export function findTilesAround(
  longitude: number,
  latitude: number,
  level: number,
  radius: number,
): TileAddress[] {
  const side = 2 ** level;
  const mercator = Math.asinh(Math.tan((latitude * Math.PI) / 180));
  const x = Math.floor(((longitude + 180) / 360) * side);
  const y = Math.floor(((1 - mercator / Math.PI) / 2) * side);
  const tiles: TileAddress[] = [];
  for (let row = Math.max(y - radius, 0); row <= Math.min(y + radius, side - 1); row += 1) {
    for (let column = x - radius; column <= x + radius; column += 1) {
      tiles.push({ level, x: (column + side) % side, y: row });
    }
  }
  return tiles;
}

/** Converts the points of a tile to places. The name is in the given language when there is one. */
export function toPlaces(
  points: readonly TilePoint[],
  tile: TileAddress,
  language: string,
  isRegional: boolean,
): Place[] {
  return points.flatMap(({ layer, properties, x, y }) => {
    const kind = KINDS[`${layer}/${properties.class}`];
    const name = chooseName(properties, language);
    // Tiles repeat the points just outside their edges.
    const isInside = x >= 0 && x < 1 && y >= 0 && y < 1;
    if (!kind || !name || !isInside) {
      return [];
    }
    const side = 2 ** tile.level;
    const mercator = Math.PI * (1 - (2 * (tile.y + y)) / side);
    return [
      {
        // Some French names start with a small letter in the data: dent de Crolles.
        name: name.charAt(0).toLocaleUpperCase() + name.slice(1),
        kind,
        longitude: ((tile.x + x) / side) * 360 - 180,
        latitude: (Math.atan(Math.sinh(mercator)) * 180) / Math.PI,
        altitude: typeof properties.ele === 'number' ? properties.ele : null,
        rank: isRegional && typeof properties.rank === 'number' ? properties.rank : null,
      },
    ];
  });
}

/** The name in the language of the site, unless it only shortens the full name used on the spot. */
function chooseName(properties: TilePoint['properties'], language: string): string | null {
  const [local, translated] = [properties.name, properties[`name:${language}`]];
  if (typeof local !== 'string' || typeof translated !== 'string') {
    return typeof local === 'string' ? local : null;
  }
  const hasTwoLanguages = local.includes(' / ');
  return local.startsWith(translated) && !hasTwoLanguages ? local : translated;
}

/** Farthest distance where the name of a place shows: the less important it is, the closer. */
export function findReach({ kind, rank }: Place): number {
  const { first, local, firstRank, decrease } = PLACE_REACH_M[kind];
  return rank === null ? local : first / (1 + decrease * Math.max(rank - firstRank, 0));
}

/** Removes the copies of places that are in several tiles. The first copy is kept. */
export function mergePlaces(places: readonly Place[]): Place[] {
  const known = new Map<string, Place[]>();
  const merged: Place[] = [];
  for (const place of places) {
    const key = `${place.kind}/${place.name}`;
    const namesakes = known.get(key) ?? [];
    const limit = place.kind === 'lake' ? SAME_LAKE_DEG : SAME_PLACE_DEG;
    const copy = namesakes.find(
      (other) =>
        Math.abs(other.latitude - place.latitude) < limit &&
        Math.abs(other.longitude - place.longitude) < limit,
    );
    if (!copy) {
      const added = { ...place };
      known.set(key, [...namesakes, added]);
      merged.push(added);
    } else {
      copy.rank ??= place.rank;
    }
  }
  return merged;
}
