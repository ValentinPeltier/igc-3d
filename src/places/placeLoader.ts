import { Cartographic, sampleTerrain, type TerrainProvider } from 'cesium';
import {
  PLACES_LEVELS,
  PLACES_TERRAIN_SHIFT,
  PLACES_TILE_RADIUS,
  PLACES_URL,
  SAMPLED_ALTITUDE_STEP_M,
} from '../config';
import {
  findTilesAround,
  mergePlaces,
  type Place,
  PLACE_LAYERS,
  type TileAddress,
  toPlaces,
} from './places';
import { readTilePoints } from './vectorTile';

const NOT_FOUND = 404;

/** Loads the places around a position, and keeps them for the next time. */
export class PlaceLoader {
  private readonly tiles = new Map<string, Promise<Place[]>>();
  private template: Promise<string> | null = null;

  constructor(
    private readonly terrain: TerrainProvider,
    private readonly findLanguage: () => string,
  ) {}

  /** Loads the detailed tiles first: their copy of a place is more accurate. */
  async loadAround(longitude: number, latitude: number): Promise<Place[]> {
    const { near, far } = PLACES_LEVELS;
    const lists = await Promise.all(
      [near, far].flatMap((level) =>
        findTilesAround(longitude, latitude, level, PLACES_TILE_RADIUS).map((tile) =>
          this.loadTile(tile, level === far),
        ),
      ),
    );
    return mergePlaces(lists.flat());
  }

  private loadTile(tile: TileAddress, isRegional: boolean): Promise<Place[]> {
    const language = this.findLanguage();
    const key = `${language}/${tile.level}/${tile.x}/${tile.y}`;
    const known = this.tiles.get(key);
    if (known) {
      return known;
    }
    const places = this.fetchTile(tile, language, isRegional);
    this.tiles.set(key, places);
    // A failed request must be tried again the next time.
    places.catch(() => this.tiles.delete(key));
    return places;
  }

  private async fetchTile(
    tile: TileAddress,
    language: string,
    isRegional: boolean,
  ): Promise<Place[]> {
    const template = await this.findTemplate();
    const url = template
      .replace('{z}', String(tile.level))
      .replace('{x}', String(tile.x))
      .replace('{y}', String(tile.y));
    const response = await fetch(url);
    if (response.status === NOT_FOUND) {
      return [];
    }
    const points = readTilePoints(new Uint8Array(await readBody(response)), PLACE_LAYERS);
    const places = toPlaces(points, tile, language, isRegional);
    await this.measureAltitudes(places, tile.level + PLACES_TERRAIN_SHIFT);
    return places;
  }

  /** The address of the tiles changes with each update of the map data. */
  private findTemplate(): Promise<string> {
    this.template ??= fetch(PLACES_URL)
      .then(readJson)
      .then(({ tiles }) => tiles[0]!)
      .catch((error: unknown) => {
        this.template = null;
        throw error;
      });
    return this.template;
  }

  /** Reads on the terrain the altitudes that the map data does not give, such as those of villages. */
  private async measureAltitudes(places: readonly Place[], level: number): Promise<void> {
    const unknown = places.filter((place) => place.altitude === null);
    const positions = await sampleTerrain(
      this.terrain,
      level,
      unknown.map((place) => Cartographic.fromDegrees(place.longitude, place.latitude)),
    );
    unknown.forEach((place, i) => {
      const height = positions[i]!.height;
      if (Number.isFinite(height)) {
        place.altitude = Math.round(height / SAMPLED_ALTITUDE_STEP_M) * SAMPLED_ALTITUDE_STEP_M;
      }
    });
  }
}

function readBody(response: Response): Promise<ArrayBuffer> {
  if (!response.ok) {
    throw new Error(`Places: ${response.status}`);
  }
  return response.arrayBuffer();
}

function readJson(response: Response): Promise<{ tiles: string[] }> {
  if (!response.ok) {
    throw new Error(`Places: ${response.status}`);
  }
  return response.json() as Promise<{ tiles: string[] }>;
}
