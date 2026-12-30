import type { BrowserContext, Route } from '@playwright/test';

/** Invented take-off, next to the invented flights. */
export const FLYING_SITE = 'Colline Exemple';

const FLYING_SITES = {
  features: [
    {
      geometry: { coordinates: [6.2, 45.803] },
      properties: {
        toponym: FLYING_SITE,
        status: 'officiel',
        possible_usages_text: 'parapente',
        flying_functions_text: 'décollage',
        altitude: 467,
      },
    },
  ],
};
const HEADERS = { 'access-control-allow-origin': '*' };

/** Flat ground, 467 m high everywhere: as the landing of the demo flight and both ends of the test flights. */
const answerGround = (route: Route) =>
  route.fulfill({ path: 'e2e/fixtures/ground-467m.webp', contentType: 'image/webp', headers: HEADERS });
/** The same green photo everywhere. */
const answerPhoto = (route: Route) =>
  route.fulfill({ path: 'e2e/fixtures/photo.webp', contentType: 'image/webp', headers: HEADERS });

const SERVICES: readonly [start: string, answer: (route: Route) => Promise<void>][] = [
  ['https://tiles.mapterhorn.com/imagery/', answerPhoto],
  ['https://tiles.mapterhorn.com/', answerGround],
  ['https://data.geopf.fr/', answerPhoto],
  [
    'https://tiles.openfreemap.org/planet/',
    // No named place there.
    (route) => route.fulfill({ status: 404, headers: HEADERS }),
  ],
  [
    'https://tiles.openfreemap.org/',
    (route) =>
      route.fulfill({
        json: { tiles: ['https://tiles.openfreemap.org/planet/{z}/{x}/{y}.pbf'] },
        headers: HEADERS,
      }),
  ],
  ['https://www.data.gouv.fr/', (route) => route.fulfill({ json: FLYING_SITES, headers: HEADERS })],
];

/** What the page asked to other sites. */
export interface OutsideRequests {
  /** Requests to the known services, answered by the tests. */
  replaced: string[];
  /** Requests that the site should not make, such as the weather while the clouds are off. */
  unexpected: string[];
}

/** Answers in place of the map services: the tests load nothing from them, and always see the same map. */
export async function replaceServices(context: BrowserContext, siteUrl: string): Promise<OutsideRequests> {
  const requests: OutsideRequests = { replaced: [], unexpected: [] };
  await context.route(
    (url) => /^https?:$/.test(url.protocol) && url.origin !== new URL(siteUrl).origin,
    async (route) => {
      const url = route.request().url();
      const service = SERVICES.find(([start]) => url.startsWith(start));
      requests[service ? 'replaced' : 'unexpected'].push(url);
      await (service ? service[1](route) : route.abort());
    },
  );
  return requests;
}
