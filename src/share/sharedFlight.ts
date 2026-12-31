/*
 * A shared flight is its IGC file, compressed then encrypted on the device. The hosting keeps the result, and
 * the key only exists in the link, after the `#`, which browsers never send.
 */
import { AppError } from '../errors';
import { SHARE_ID_PATTERN, SHARE_MAX_BYTES } from './shareLimits';

const IV_LENGTH = 12;
const HASH_PATTERN = /^#vol=([\w-]{16})\.([\w-]{43})$/;

export interface ShareReference {
  id: string;
  key: string;
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function transform(
  data: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const output = new Blob([data]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(output).arrayBuffer());
}

/** Compresses and encrypts a file with a new key. */
export async function packFlight(text: string): Promise<{ body: Uint8Array<ArrayBuffer>; key: string }> {
  const compressed = await transform(new TextEncoder().encode(text), new CompressionStream('gzip'));
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, compressed);
  const body = new Uint8Array(IV_LENGTH + encrypted.byteLength);
  body.set(iv);
  body.set(new Uint8Array(encrypted), IV_LENGTH);
  const raw = await crypto.subtle.exportKey('raw', key);
  return { body, key: toBase64Url(new Uint8Array(raw)) };
}

/** Gives back the file of `packFlight`. Fails with another key, or if a byte changed. */
export async function unpackFlight(body: Uint8Array<ArrayBuffer>, key: string): Promise<string> {
  const secret = await crypto.subtle.importKey('raw', fromBase64Url(key), 'AES-GCM', false, ['decrypt']);
  const iv = body.subarray(0, IV_LENGTH);
  const compressed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, secret, body.subarray(IV_LENGTH));
  const file = await transform(new Uint8Array(compressed), new DecompressionStream('gzip'));
  return new TextDecoder().decode(file);
}

/** The shared flight that the address of the page asks for, if any. */
export function findSharedFlight(hash: string): ShareReference | null {
  const match = HASH_PATTERN.exec(hash);
  return match ? { id: match[1]!, key: match[2]! } : null;
}

/** Sends a flight to the hosting, and returns the link that opens it. */
export async function createShareLink(text: string, siteUrl: string): Promise<string> {
  const { body, key } = await packFlight(text);
  if (body.byteLength > SHARE_MAX_BYTES) {
    throw new AppError('errors.shareTooLarge');
  }
  const response = await fetch('/api/flights', { method: 'POST', body }).catch(() => null);
  const answer: unknown = response?.ok ? await response.json().catch(() => null) : null;
  const id = (answer as { id?: unknown } | null)?.id;
  if (typeof id !== 'string' || !SHARE_ID_PATTERN.test(id)) {
    throw new AppError('errors.shareFailed');
  }
  return `${siteUrl}#vol=${id}.${key}`;
}

/** Downloads and decrypts the file of a shared flight. */
export async function readSharedFlight({ id, key }: ShareReference): Promise<string> {
  const response = await fetch(`/api/flights/${id}`).catch(() => null);
  if (response?.status === 404) {
    throw new AppError('errors.shareExpired');
  }
  if (!response?.ok) {
    throw new AppError('errors.shareNotLoaded');
  }
  try {
    return await unpackFlight(new Uint8Array(await response.arrayBuffer()), key);
  } catch {
    // The link was cut or changed: its key does not open the file.
    throw new AppError('errors.shareDamaged');
  }
}
