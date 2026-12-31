import { describe, expect, test } from 'vitest';
import { onRequestGet } from '../functions/api/flights/[id]';
import { onRequestPost } from '../functions/api/flights/index';
import type { Env } from '../functions/flightStore';
import { findSharedFlight, packFlight, unpackFlight } from '../src/share/sharedFlight';
import { SHARE_DAYS, SHARE_MAX_BYTES } from '../src/share/shareLimits';

const FILE = 'HFDTE290726\r\nHFPLTPILOT:Zoé\r\nB1200004552000N00634000EA0100001000\r\n'.repeat(50);

function createEnv() {
  const values = new Map<string, ArrayBuffer>();
  const lifetimes: number[] = [];
  const env: Env = {
    FLIGHTS: {
      async put(key, value, { expirationTtl }) {
        values.set(key, value);
        lifetimes.push(expirationTtl);
      },
      async get(key) {
        return values.get(key) ?? null;
      },
    },
  };
  return { env, lifetimes };
}

function post(env: Env, body: Uint8Array<ArrayBuffer>, origin = 'https://site.test') {
  const request = new Request('https://site.test/api/flights', { method: 'POST', body, headers: { origin } });
  return onRequestPost({ request, env });
}

describe('shared flight', () => {
  test('comes back as it was, only with its key', async () => {
    const { body, key } = await packFlight(FILE);
    expect(body.byteLength).toBeLessThan(FILE.length);
    expect(await unpackFlight(body, key)).toBe(FILE);
    const other = await packFlight(FILE);
    await expect(unpackFlight(body, other.key)).rejects.toThrow();
  });

  test('is kept by the hosting, then read with its identifier', async () => {
    const { env, lifetimes } = createEnv();
    const { body, key } = await packFlight(FILE);
    const { id } = (await (await post(env, body)).json()) as { id: string };
    expect(lifetimes).toEqual([SHARE_DAYS * 86_400]);
    expect(findSharedFlight(`#vol=${id}.${key}`)).toEqual({ id, key });
    const response = await onRequestGet({ env, params: { id } });
    expect(await unpackFlight(new Uint8Array(await response.arrayBuffer()), key)).toBe(FILE);
  });

  test('is refused when too large, from another site or without storage', async () => {
    const { env } = createEnv();
    expect((await post(env, new Uint8Array(SHARE_MAX_BYTES + 1))).status).toBe(413);
    expect((await post(env, new Uint8Array(10), 'https://other.test')).status).toBe(403);
    expect((await post({}, new Uint8Array(10))).status).toBe(503);
    expect((await onRequestGet({ env, params: { id: 'AAAAAAAAAAAAAAAA' } })).status).toBe(404);
  });

  test('is not asked by another address', () => {
    expect(findSharedFlight('')).toBeNull();
    expect(findSharedFlight('#vol=abc.def')).toBeNull();
  });
});
