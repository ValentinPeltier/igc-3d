/*
 * Keeps the files of the site on the device, so that it opens without a network. The map services are on
 * other hosts and are left alone. The build (scripts/serviceWorkerPlugin.ts) adds the three constants.
 */
declare const PRECACHE: readonly string[];
declare const VERSION: string;
declare const CESIUM_PATH: string;

const worker = self as unknown as ServiceWorkerGlobalScope;

/** The page and the scripts of this version of the site. */
const SHELL_CACHE = `shell-${VERSION}`;
/** The other files, kept when they are first used. */
const FILES_CACHE = 'files';

async function install(): Promise<void> {
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll([...PRECACHE]);
}

async function removeOldFiles(): Promise<void> {
  const names = await caches.keys();
  const oldShells = names.filter((name) => name.startsWith('shell-') && name !== SHELL_CACHE);
  await Promise.all(oldShells.map((name) => caches.delete(name)));
  const files = await caches.open(FILES_CACHE);
  const oldCesium = (await files.keys()).filter(({ url }) => {
    const path = new URL(url).pathname;
    return path.startsWith('/cesiumStatic/') && !path.startsWith(CESIUM_PATH);
  });
  await Promise.all(oldCesium.map((request) => files.delete(request)));
}

async function keep(request: Request, response: Response): Promise<void> {
  // The hosting answers a missing file with the page: it must not take the place of a script.
  const isPage = response.headers.get('content-type')?.startsWith('text/html');
  if (response.status !== 200 || isPage) return;
  const cache = await caches.open(FILES_CACHE);
  await cache.put(request, response);
}

async function fetchAndKeep(event: FetchEvent): Promise<Response> {
  const response = await fetch(event.request);
  // A full storage must not fail the request.
  event.waitUntil(keep(event.request, response.clone()).catch(() => {}));
  return response;
}

/** For the files whose name changes with their content or with the version. */
async function cacheFirst(event: FetchEvent): Promise<Response> {
  const cached = await caches.match(event.request, { ignoreVary: true });
  return cached ?? fetchAndKeep(event);
}

/** For the files that a new version of the site changes under the same name. */
async function networkFirst(event: FetchEvent): Promise<Response> {
  try {
    return await fetchAndKeep(event);
  } catch (error) {
    const cached = await caches.match(event.request, { ignoreVary: true });
    if (cached) return cached;
    throw error;
  }
}

/** Without a network, the page of this version, whose scripts are all kept. */
async function openPage(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch (error) {
    const cache = await caches.open(SHELL_CACHE);
    const page = await cache.match('/', { ignoreVary: true });
    if (page) return page;
    throw error;
  }
}

// No `skipWaiting`: an open page of the previous version still needs its own scripts.
worker.addEventListener('install', (event) => event.waitUntil(install()));
worker.addEventListener('activate', (event) =>
  event.waitUntil(removeOldFiles().then(() => worker.clients.claim())),
);
worker.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== worker.location.origin) return;
  // The shared flights expire: the device must not keep them.
  if (pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') event.respondWith(openPage(request));
  else if (/^\/(assets|cesiumStatic)\//.test(pathname)) event.respondWith(cacheFirst(event));
  else event.respondWith(networkFirst(event));
});
