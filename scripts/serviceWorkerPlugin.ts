import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { transformWithOxc, type Plugin } from 'vite';

const SOURCE = `${import.meta.dirname}/../src/pwa/serviceWorker.ts`;
/** Files of `public` that the app needs to open. The models and the demo flight are kept once used. */
const PUBLIC_FILES = ['favicon.svg', 'manifest.webmanifest', 'icons/icon-192.png'];

// A refusal, as in some private windows, only leaves the app without its offline use.
const REGISTRATION = `if ('serviceWorker' in navigator)
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(console.warn));`;

/**
 * Writes `sw.js`, with the list of the files of the build to keep on the device, and has the page install it.
 * Only the build does so: the files of the development server must not be kept.
 */
export function serviceWorker(cesiumPath: string): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    // After the plugin of Vite that adds the page to the files of the build.
    enforce: 'post',
    transformIndexHtml: () => [{ tag: 'script', children: REGISTRATION, injectTo: 'body' }],
    async generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((file) => file !== 'index.html' && !file.endsWith('.map'));
      const precache = ['/', ...[...files, ...PUBLIC_FILES].sort().map((file) => `/${file}`)];
      const { code } = await transformWithOxc(readFileSync(SOURCE, 'utf8'), SOURCE);
      // A new page, a new list or new code makes a new cache.
      const page = bundle['index.html'];
      const version = createHash('sha256')
        .update(JSON.stringify([precache, page?.type === 'asset' ? String(page.source) : '', code]))
        .digest('hex')
        .slice(0, 12);
      const constants = [
        `const PRECACHE = ${JSON.stringify(precache)};`,
        `const VERSION = ${JSON.stringify(version)};`,
        `const CESIUM_PATH = ${JSON.stringify(cesiumPath)};`,
      ];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `${constants.join('\n')}\n${code}` });
    },
  };
}
