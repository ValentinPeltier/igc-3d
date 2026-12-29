import { describe, expect, it } from 'vitest';
import { chooseLabels } from '../src/places/chooseLabels';
import { findReach, findTilesAround, mergePlaces, type Place, toPlaces } from '../src/places/places';
import { readTilePoints } from '../src/places/vectorTile';

const encoder = new TextEncoder();
/** Field of a Protocol Buffers message. The numbers of these tests fit in one or two bytes. */
const varint = (value: number) =>
  value < 128 ? [value] : [(value % 128) + 128, Math.floor(value / 128)];
const numberField = (id: number, value: number) => [id << 3, ...varint(value)];
const bytesField = (id: number, bytes: readonly number[]) => [
  (id << 3) | 2,
  ...varint(bytes.length),
  ...bytes,
];
const textField = (id: number, text: string) => bytesField(id, [...encoder.encode(text)]);

const peakTile = new Uint8Array(
  bytesField(3, [
    ...textField(1, 'mountain_peak'),
    ...bytesField(2, [
      ...bytesField(2, [0, 0, 1, 1, 2, 2]),
      ...numberField(3, 1),
      // One point, at 1024 and 2048 on a side of 4096.
      ...bytesField(4, [9, ...varint(2048), ...varint(4096)]),
    ]),
    ...['class', 'name', 'ele'].flatMap((key) => textField(3, key)),
    ...bytesField(4, textField(1, 'peak')),
    ...bytesField(4, textField(1, 'Dent de Crolles')),
    ...bytesField(4, numberField(4, 2062)),
    ...numberField(5, 4096),
  ]),
);

const village = (changes: Partial<Place>): Place => ({
  name: 'Lumbin',
  kind: 'village',
  longitude: 5.91,
  latitude: 45.306,
  altitude: 250,
  rank: null,
  ...changes,
});

describe('readTilePoints', () => {
  it('reads a point and its properties', () => {
    expect(readTilePoints(peakTile, new Set(['mountain_peak']))).toEqual([
      {
        layer: 'mountain_peak',
        properties: { class: 'peak', name: 'Dent de Crolles', ele: 2062 },
        x: 0.25,
        y: 0.5,
      },
    ]);
  });

  it('ignores the other layers', () => {
    expect(readTilePoints(peakTile, new Set(['place']))).toEqual([]);
  });
});

describe('toPlaces', () => {
  it('converts the position in the tile to degrees', () => {
    const points = readTilePoints(peakTile, new Set(['mountain_peak']));
    const [place] = toPlaces(points, { level: 0, x: 0, y: 0 }, 'fr', true);
    expect(place).toMatchObject({ name: 'Dent de Crolles', kind: 'peak', altitude: 2062 });
    expect(place!.longitude).toBeCloseTo(-90);
    expect(place!.latitude).toBeCloseTo(0);
  });

  it('prefers the name in the language of the site', () => {
    const properties = { class: 'city', name: 'Torino', 'name:fr': 'turin' };
    const point = { layer: 'place', properties, x: 0.5, y: 0.5 };
    expect(toPlaces([point], { level: 0, x: 0, y: 0 }, 'fr', true)[0]!.name).toBe('Turin');
  });
});

describe('the name of a place', () => {
  it('stays complete when the translation is shorter', () => {
    const readName = (name: string, translated: string) => {
      const properties = { class: 'village', name, 'name:fr': translated };
      const point = { layer: 'place', properties, x: 0.5, y: 0.5 };
      return toPlaces([point], { level: 0, x: 0, y: 0 }, 'fr', false)[0]!.name;
    };
    expect(readName('Saint-Hilaire-du-Touvet', 'Saint-Hilaire')).toBe('Saint-Hilaire-du-Touvet');
    expect(readName('Mont Blanc / Monte Bianco', 'Mont Blanc')).toBe('Mont Blanc');
  });
});

describe('findTilesAround', () => {
  it('returns the tile of the position and its neighbours', () => {
    const tiles = findTilesAround(5.87, 45.3076, 12, 1);
    expect(tiles).toHaveLength(9);
    expect(tiles[4]).toEqual({ level: 12, x: 2114, y: 1468 });
  });
});

describe('mergePlaces', () => {
  it('keeps one copy of a place, and both villages with the same name', () => {
    const merged = mergePlaces([
      village({}),
      village({ latitude: 45.3061, altitude: 260, rank: 12 }),
      village({ latitude: 46 }),
    ]);
    expect(merged).toEqual([village({ rank: 12 }), village({ latitude: 46 })]);
  });
});

describe('findReach', () => {
  it('shows important places from farther', () => {
    const dentDeCrolles = findReach(village({ kind: 'peak', rank: 1 }));
    const smallPeak = findReach(village({ kind: 'peak', rank: 5 }));
    const lumbin = findReach(village({ rank: 20 }));
    expect(dentDeCrolles).toBeGreaterThan(2 * smallPeak);
    expect(smallPeak).toBeGreaterThan(lumbin);
  });
});

describe('chooseLabels', () => {
  const box = { top: 0, width: 10, height: 10 };
  const near = { ...box, left: 0, score: 0.1 };
  const overlapping = { ...box, left: 5, score: 0.2 };
  const far = { ...box, left: 20, score: 0.9 };

  it('keeps the most important labels that do not overlap', () => {
    expect(chooseLabels([far, overlapping, near], 10, () => true)).toEqual([near, far]);
    expect(chooseLabels([far, overlapping, near], 1, () => true)).toEqual([near]);
  });

  it('gives the room of a hidden label to another one', () => {
    expect(chooseLabels([near, overlapping], 10, (label) => label !== near)).toEqual([overlapping]);
  });
});
