import { SHARE_DAYS, SHARE_MAX_BYTES } from '../../../src/share/shareLimits';
import type { Env } from '../../flightStore';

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
  // 12 random bytes: 16 characters that cannot be guessed.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const id = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_');
  try {
    await env.FLIGHTS.put(id, body, { expirationTtl: SHARE_DAYS * 24 * 60 * 60 });
  } catch {
    // The free plan refuses to write once a limit is reached, instead of charging.
    return new Response(null, { status: 507 });
  }
  return Response.json({ id });
}
