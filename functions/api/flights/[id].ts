import { SHARE_ID_PATTERN } from '../../../src/share/shareLimits';
import type { Env } from '../../flightStore';

interface Context {
  env: Env;
  params: { id: string };
}

/** Gives back an encrypted flight, or 404 once it has expired. */
export async function onRequestGet({ env, params }: Context): Promise<Response> {
  if (!env.FLIGHTS) {
    return new Response(null, { status: 503 });
  }
  const body = SHARE_ID_PATTERN.test(params.id) ? await env.FLIGHTS.get(params.id, 'arrayBuffer') : null;
  return body
    ? new Response(body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' } })
    : new Response(null, { status: 404 });
}
