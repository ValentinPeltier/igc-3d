import { SHARE_DAYS, SHARE_MAX_BYTES } from '../../../src/share/shareLimits';
import type { Env } from '../../flightStore';
import {
  addShare,
  countShare,
  describeQuota,
  explainFailure,
  findRefusal,
  readCounters,
} from '../../shareCounters';

/** Tells the sender what is left of their limit. Writes nothing. */
export async function onRequestGet({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!env.FLIGHTS) {
    return new Response(null, { status: 503 });
  }
  const counters = await readCounters(env.FLIGHTS, request, Date.now());
  return Response.json(describeQuota(counters), { headers: { 'cache-control': 'no-store' } });
}

/** Keeps an encrypted flight for `SHARE_DAYS` days, under a random identifier. */
export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!env.FLIGHTS) {
    return new Response(null, { status: 503 });
  }
  // Another site must not fill the storage through the browsers of its visitors.
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, { status: 403 });
  }
  if (Number(request.headers.get('content-length')) > SHARE_MAX_BYTES) {
    return new Response(null, { status: 413 });
  }
  const body = await request.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > SHARE_MAX_BYTES) {
    return new Response(null, { status: body.byteLength === 0 ? 400 : 413 });
  }
  const now = Date.now();
  const counters = await readCounters(env.FLIGHTS, request, now);
  const refusal = findRefusal(counters);
  if (refusal) {
    return Response.json(refusal, { status: 429 });
  }
  // 12 random bytes: 16 characters that cannot be guessed.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_');
  try {
    const expirationTtl = SHARE_DAYS * 24 * 60 * 60;
    await env.FLIGHTS.put(id, body, { expirationTtl, metadata: { size: body.byteLength } });
  } catch {
    // The free plan refuses to write once a limit is reached, instead of charging.
    return Response.json(await explainFailure(env.FLIGHTS, body.byteLength, now), { status: 507 });
  }
  const counted = addShare(counters, now);
  await countShare(env.FLIGHTS, counted);
  // Sent with the identifier: reading the counters again could still give the old ones.
  return Response.json({ id, quota: describeQuota(counted) });
}
