/** A named point of a vector tile. Its position goes from 0 to 1 across the tile. */
export interface TilePoint {
  layer: string;
  properties: Record<string, string | number | boolean>;
  x: number;
  y: number;
}

type Field = [id: number, value: number | Uint8Array];

const text = new TextDecoder();
const DEFAULT_EXTENT = 4096;
const POLYGON = 3;

/**
 * Reads the points of some layers of a Mapbox Vector Tile. A line gives its middle point.
 * Format: https://github.com/mapbox/vector-tile-spec/tree/master/2.1
 */
export function readTilePoints(tile: Uint8Array, layers: ReadonlySet<string>): TilePoint[] {
  return bytesOf(readFields(tile), 3).flatMap((layer) => readLayer(layer, layers));
}

function readLayer(layer: Uint8Array, wanted: ReadonlySet<string>): TilePoint[] {
  const fields = readFields(layer);
  const name = text.decode(bytesOf(fields, 1)[0]);
  if (!wanted.has(name)) {
    return [];
  }
  const keys = bytesOf(fields, 3).map((key) => text.decode(key));
  const values = bytesOf(fields, 4).map(readValue);
  const extent = numberOf(fields, 5) ?? DEFAULT_EXTENT;
  return bytesOf(fields, 2).flatMap((bytes) => {
    const feature = readFields(bytes);
    const position = numberOf(feature, 3) !== POLYGON && findMiddle(bytesOf(feature, 4)[0]);
    if (!position) {
      return [];
    }
    const tags = readNumbers(bytesOf(feature, 2)[0] ?? new Uint8Array());
    const properties: TilePoint['properties'] = {};
    for (let i = 0; i + 1 < tags.length; i += 2) {
      properties[keys[tags[i]!]!] = values[tags[i + 1]!]!;
    }
    return [{ layer: name, properties, x: position.x / extent, y: position.y / extent }];
  });
}

/** Follows the drawing commands, and returns the vertex in the middle of the list. */
function findMiddle(geometry: Uint8Array | undefined): { x: number; y: number } | null {
  const commands = readNumbers(geometry ?? new Uint8Array());
  const vertices: { x: number; y: number }[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i < commands.length; ) {
    const count = commands[i]! >> 3;
    i += 1;
    for (let vertex = 0; vertex < count && i + 1 < commands.length; vertex += 1, i += 2) {
      x += unzigzag(commands[i]!);
      y += unzigzag(commands[i + 1]!);
      vertices.push({ x, y });
    }
  }
  return vertices[Math.floor(vertices.length / 2)] ?? null;
}

function readValue(bytes: Uint8Array): string | number | boolean {
  const [id, value] = readFields(bytes)[0] ?? [1, new Uint8Array()];
  if (typeof value === 'number') {
    return id === 7 ? value === 1 : id === 6 ? unzigzag(value) : value;
  }
  const view = new DataView(value.buffer, value.byteOffset, value.byteLength);
  switch (id) {
    case 2:
      return view.getFloat32(0, true);
    case 3:
      return view.getFloat64(0, true);
    default:
      return text.decode(value);
  }
}

/** Splits a Protocol Buffers message into its fields. */
function readFields(bytes: Uint8Array): Field[] {
  const fields: Field[] = [];
  let at = 0;
  while (at < bytes.length) {
    const [key, afterKey] = readVarint(bytes, at);
    at = afterKey;
    const type = key & 7;
    if (type === 0) {
      const [value, next] = readVarint(bytes, at);
      fields.push([key >> 3, value]);
      at = next;
    } else {
      const [length, start] = type === 2 ? readVarint(bytes, at) : [type === 5 ? 4 : 8, at];
      fields.push([key >> 3, bytes.subarray(start, start + length)]);
      at = start + length;
    }
  }
  return fields;
}

function readNumbers(bytes: Uint8Array): number[] {
  const numbers: number[] = [];
  for (let at = 0; at < bytes.length; ) {
    const [value, next] = readVarint(bytes, at);
    numbers.push(value);
    at = next;
  }
  return numbers;
}

/** Multiplies instead of shifting bits, because shifts are limited to 32 bits. */
function readVarint(bytes: Uint8Array, start: number): [value: number, next: number] {
  let value = 0;
  let scale = 1;
  let at = start;
  while (at < bytes.length) {
    const byte = bytes[at]!;
    at += 1;
    value += (byte & 127) * scale;
    scale *= 128;
    if (byte < 128) {
      break;
    }
  }
  return [value, at];
}

const unzigzag = (value: number) => (value % 2 === 0 ? value / 2 : -(value + 1) / 2);

const bytesOf = (fields: Field[], id: number): Uint8Array[] =>
  fields.flatMap(([field, value]) => (field === id && typeof value !== 'number' ? [value] : []));

function numberOf(fields: Field[], id: number): number | undefined {
  const value = fields.find(([field]) => field === id)?.[1];
  return typeof value === 'number' ? value : undefined;
}
