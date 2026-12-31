import { describe, expect, test } from 'vitest';
import { onRequestGet } from '../functions/api/flights/[id]';
import { onRequestGet as onRequestQuota, onRequestPost } from '../functions/api/flights/index';
import type { Env } from '../functions/flightStore';
import { describeRefusal, findSharedFlight, packFlight, unpackFlight } from '../src/share/sharedFlight';
import { SHARE_DAYS, SHARE_MAX_BYTES, SHARES_PER_SENDER, SHARES_PER_SITE } from '../src/share/shareLimits';

const FILE = 'HFDTE290726\r\nHFPLTPILOT:Zoé\r\nB1200004552000N00634000EA0100001000\r\n'.repeat(50);

function createEnv(isRefusing = false) {
  const values = new Map<string, ArrayBuffer | string>();
  const lifetimes: number[] = [];
  const env: Env = {
    FLIGHTS: {
      async put(key, value, { expirationTtl }) {
        if (isRefusing) throw new Error('refused');
        values.set(key, value);
        if (!key.includes(':')) lifetimes.push(expirationTtl);
      },
      async get(key: string) {
        return (values.get(key) ?? null) as never;
      },
      async list() {
        return { keys: [...values.keys()].map((name) => ({ name })), list_complete: true };
      },
    },
  };
  return { env, lifetimes };
}

function post(env: Env, body: Uint8Array<ArrayBuffer>, origin = 'https://site.test', address = '192.0.2.1') {
  const headers = { origin, 'cf-connecting-ip': address };
  const request = new Request('https://site.test/api/flights', { method: 'POST', body, headers });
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

  test('is limited for one sender, then for the whole site', async () => {
    const { env } = createEnv();
    const share = (address: string) => post(env, new Uint8Array(10), undefined, address);
    const start = Date.now();
    for (let i = 0; i < SHARES_PER_SENDER; i += 1) {
      // The same user can take any address of their IPv6 block.
      expect((await share(`2001:db8:1:2::${i + 1}`)).status).toBe(200);
    }
    const refused = await share('2001:db8:1:2:ffff::1');
    expect(refused.status).toBe(429);
    const { limit, retryAt } = (await refused.json()) as { limit: string; retryAt: number };
    expect(limit).toBe('sender');
    expect(retryAt).toBeGreaterThanOrEqual(start + 86_400_000);
    for (let i = SHARES_PER_SENDER; i < SHARES_PER_SITE; i += 1) {
      expect((await share(`198.51.100.${i}`)).status).toBe(200);
    }
    expect(await (await share('203.0.113.9')).json()).toMatchObject({ limit: 'site' });
  });

  test('tells the sender what is left, without counting the question', async () => {
    const { env } = createEnv();
    const ask = async () => {
      const headers = { 'cf-connecting-ip': '192.0.2.1' };
      const request = new Request('https://site.test/api/flights', { headers });
      return (await onRequestQuota({ request, env })).json();
    };
    const fresh = { used: 0, max: SHARES_PER_SENDER, siteLeft: SHARES_PER_SITE, nextAt: null };
    expect(await ask()).toEqual(fresh);
    const start = Date.now();
    const { quota } = (await (await post(env, new Uint8Array(10))).json()) as { quota: { nextAt: number } };
    expect(quota).toMatchObject({ used: 1, siteLeft: SHARES_PER_SITE - 1 });
    expect(quota.nextAt).toBeGreaterThanOrEqual(start + 86_400_000);
    expect(await ask()).toEqual(quota);
    expect(await ask()).toEqual(quota);
  });

  test('tells when to try again after the free quota', async () => {
    const { env } = createEnv(true);
    const response = await post(env, new Uint8Array(10));
    expect(response.status).toBe(507);
    const answer = (await response.json()) as { retryAt: number };
    expect(answer).toMatchObject({ limit: 'quota' });
    expect(answer.retryAt % 86_400_000).toBe(0);
    expect(describeRefusal(answer).messageKey).toBe('errors.shareQuota');
    expect(describeRefusal(null).messageKey).toBe('errors.shareFailed');
  });

  test('is not asked by another address', () => {
    expect(findSharedFlight('')).toBeNull();
    expect(findSharedFlight('#vol=abc.def')).toBeNull();
  });
});
