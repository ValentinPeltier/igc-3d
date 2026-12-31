/*
 * The limits of the sharing. The counters are in the storage of the flights, under names with a colon, which
 * no flight has. Workers KV is not instant: a burst of requests can go slightly over the limits.
 */
import {
  SHARES_PER_SENDER,
  SHARES_PER_SITE,
  type ShareQuota,
  type ShareRefusal,
} from '../src/share/shareLimits';
import type { FlightStore, StoredKey } from './flightStore';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Storage of the free plan of Workers KV. */
const STORE_BYTES = 1_000_000_000;

interface Counter {
  key: string;
  max: number;
  /** Times of the shares of the last 24 hours. */
  times: number[];
}

export interface Refusal {
  limit: ShareRefusal;
  /** Milliseconds since 1970. */
  retryAt: number;
}

/** An IPv6 user has a whole block of addresses: only its first half names them. */
function findNetwork(address: string): string {
  if (!address.includes(':')) return address;
  const [head = '', tail = ''] = address.split('::');
  const start = head ? head.split(':') : [];
  const end = tail ? tail.split(':') : [];
  const zeros: string[] = Array(Math.max(0, 8 - start.length - end.length)).fill('0');
  return [...start, ...zeros, ...end].slice(0, 4).join(':');
}

/** A fingerprint of the IP address, so that the address itself is not kept. */
async function findSender(request: Request): Promise<string> {
  const network = findNetwork(request.headers.get('cf-connecting-ip') ?? '');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(network));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readCounter(store: FlightStore, key: string, max: number, now: number): Promise<Counter> {
  const stored: number[] = JSON.parse((await store.get(key, 'text')) ?? '[]');
  return { key, max, times: stored.filter((time) => time > now - DAY_MS) };
}

/** Reads the counters of the sender and of the site. */
export async function readCounters(store: FlightStore, request: Request, now: number): Promise<Counter[]> {
  const sender = await findSender(request);
  return Promise.all([
    readCounter(store, `sender:${sender}`, SHARES_PER_SENDER, now),
    readCounter(store, 'count:site', SHARES_PER_SITE, now),
  ]);
}

/** The first limit that is reached, if any. */
export function findRefusal(counters: Counter[]): Refusal | null {
  for (const { key, max, times } of counters) {
    if (times.length >= max) {
      const limit = key.startsWith('sender:') ? 'sender' : 'site';
      return { limit, retryAt: times[times.length - max]! + DAY_MS };
    }
  }
  return null;
}

/** What is left to the sender, from the counters of `readCounters`. */
export function describeQuota(counters: Counter[]): ShareQuota {
  const [sender, site] = counters as [Counter, Counter];
  const { times, max } = sender;
  // Over the limit, after a burst, a share is only freed once enough old ones stop counting.
  const oldest = times[Math.max(0, times.length - max)];
  return {
    used: Math.min(times.length, max),
    max,
    siteLeft: Math.max(0, site.max - site.times.length),
    nextAt: oldest === undefined ? null : oldest + DAY_MS,
  };
}

/** The counters once one more share is made. */
export function addShare(counters: Counter[], now: number): Counter[] {
  return counters.map((counter) => ({ ...counter, times: [...counter.times, now] }));
}

export async function countShare(store: FlightStore, counted: Counter[]): Promise<void> {
  // The flight is already kept: a counter that cannot be written must not lose its link.
  await Promise.allSettled(
    counted.map(({ key, times }) =>
      store.put(key, JSON.stringify(times), { expirationTtl: DAY_MS / 1000 }),
    ),
  );
}

async function listFlights(store: FlightStore): Promise<StoredKey[]> {
  const flights: StoredKey[] = [];
  let cursor: string | undefined;
  do {
    const page = await store.list({ cursor });
    flights.push(...page.keys.filter(({ name }) => !name.includes(':')));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return flights;
}

/** Says why the storage refused to write `size` bytes: it is full, or the writes of the day are used up. */
export async function explainFailure(store: FlightStore, size: number, now: number): Promise<Refusal> {
  const flights = await listFlights(store).catch(() => []);
  const used = flights.reduce((total, { metadata }) => total + (metadata?.size ?? 0), 0);
  if (used + size > STORE_BYTES) {
    const firstExpiration = Math.min(...flights.map(({ expiration }) => expiration ?? Infinity));
    return { limit: 'storage', retryAt: firstExpiration * 1000 };
  }
  // The quotas of the free plan start again at midnight UTC.
  return { limit: 'quota', retryAt: (Math.floor(now / DAY_MS) + 1) * DAY_MS };
}
