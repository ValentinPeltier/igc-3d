/*
 * A shared flight is its IGC file, compressed then encrypted on the device. The hosting keeps the result, and
 * the key only exists in the link, after the `#`, which browsers never send.
 */
import { AppError } from '../errors';
import { formatDate, formatTime, type MessageKey } from '../i18n';
import {
  SHARE_ID_PATTERN,
  SHARE_MAX_BYTES,
  type ShareQuota,
  type ShareRefusal,
  SHARES_PER_SENDER,
  SHARES_PER_SITE,
} from './shareLimits';

const IV_LENGTH = 12;
const HASH_PATTERN = /^#vol=([\w-]{16})\.([\w-]{43})$/;

const REFUSALS: Record<ShareRefusal, MessageKey> = {
  sender: 'errors.shareLimitSender',
  site: 'errors.shareLimitSite',
  storage: 'errors.shareStorageFull',
  quota: 'errors.shareQuota',
};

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

/** The error that tells why the hosting refused, and from when to try again. */
export function describeRefusal(answer: unknown): AppError {
  const { limit, retryAt } = (answer ?? {}) as { limit?: unknown; retryAt?: unknown };
  if (typeof limit !== 'string' || !Object.hasOwn(REFUSALS, limit) || !Number.isFinite(retryAt)) {
    return new AppError('errors.shareFailed');
  }
  return new AppError(REFUSALS[limit as ShareRefusal], {
    max: limit === 'sender' ? SHARES_PER_SENDER : SHARES_PER_SITE,
    ...formatMoment(retryAt as number),
  });
}

/** Day and time of a moment to wait for, up to the next minute: trying at the time shown must work. */
export function formatMoment(timeMs: number): { date: string; time: string } {
  const rounded = Math.ceil(timeMs / 60_000) * 60_000;
  return { date: formatDate(rounded), time: formatTime(rounded) };
}

function isQuota(value: unknown): value is ShareQuota {
  const { used, max, siteLeft, nextAt } = (value ?? {}) as Partial<ShareQuota>;
  return [used, max, siteLeft].every(Number.isFinite) && (nextAt === null || Number.isFinite(nextAt));
}

/** What is left of the limit, or `null` when the hosting cannot tell. */
export async function readShareQuota(): Promise<ShareQuota | null> {
  const response = await fetch('/api/flights').catch(() => null);
  const answer: unknown = response?.ok ? await response.json().catch(() => null) : null;
  return isQuota(answer) ? answer : null;
}

/** Sends a flight to the hosting, and returns the link that opens it. */
export async function createShareLink(
  text: string,
  siteUrl: string,
  showQuota: (quota: ShareQuota) => void = () => {},
): Promise<string> {
  const { body, key } = await packFlight(text);
  if (body.byteLength > SHARE_MAX_BYTES) {
    throw new AppError('errors.shareTooLarge');
  }
  const response = await fetch('/api/flights', { method: 'POST', body }).catch(() => null);
  const answer: unknown = await response?.json().catch(() => null);
  if (!response?.ok) {
    throw describeRefusal(answer);
  }
  const id = (answer as { id?: unknown } | null)?.id;
  if (typeof id !== 'string' || !SHARE_ID_PATTERN.test(id)) {
    throw new AppError('errors.shareFailed');
  }
  const { quota } = answer as { quota?: unknown };
  if (isQuota(quota)) {
    showQuota(quota);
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
