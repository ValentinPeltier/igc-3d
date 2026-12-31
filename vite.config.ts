import { readFileSync } from 'node:fs';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { configDefaults, defineConfig } from 'vitest/config';
import { serviceWorker } from './scripts/serviceWorkerPlugin.ts';
import { startupFailure } from './scripts/startupFailurePlugin.ts';

const cesiumSource = 'node_modules/cesium/Build/Cesium';
// The version in the path lets the browser keep these files for good (public/_headers).
const { version } = JSON.parse(readFileSync('node_modules/cesium/package.json', 'utf8'));
const cesiumBaseUrl = `cesiumStatic/${version}`;
// What the site loads while it runs: not the widgets, nor the textures of the features it does not use.
const cesiumFiles = [
  'ThirdParty',
  'Workers',
  'Assets/approximateTerrainHeights.json',
  'Assets/IAU2006_XYS',
  'Assets/Images',
  'Assets/Textures/SkyBox',
];
// The plugin keeps the source folders by default: drop node_modules/cesium/Build/Cesium.
const rename = { stripBase: cesiumSource.split('/').length };

export default defineConfig({
  define: { CESIUM_BASE_URL: JSON.stringify(`/${cesiumBaseUrl}`) },
  worker: { format: 'es' },
  resolve: { alias: { '@spz-loader/core': `${import.meta.dirname}/scripts/noSpzLoader.mjs` } },
  build: {
    // CesiumJS apart: a new version of the site does not download it again. The video encoder is left out,
    // because it is only loaded for the first video.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'cesium', test: /node_modules\/(?!h264-mp4-encoder).*\.m?js$/ }] } } },
    // CesiumJS is that large, and it all runs from the start.
    chunkSizeWarningLimit: 4500,
  },
  // Its WebAssembly file is found from the place of its script, which the optimizer would move.
  optimizeDeps: { exclude: ['@jsquash/webp'] },
  // Other working copies of the project live there. The path starts at this copy, because each of them
  // also uses this file.
  // Without `ws: false`, Firefox on Android reloads the page on each return to it: it cuts the connection
  // of the hot reload, and Vite reloads once it is back. Reload by hand after a change.
  server: { ws: false, watch: { ignored: [`${import.meta.dirname}/.worktrees/**`] } },
  // The browser tests of `e2e` run with Playwright.
  test: { exclude: [...configDefaults.exclude, '.worktrees/**', 'e2e/**'] },
  plugins: [
    startupFailure(),
    serviceWorker(`/${cesiumBaseUrl}/`),
    viteStaticCopy({
      targets: cesiumFiles.map((path) => ({ src: `${cesiumSource}/${path}`, dest: cesiumBaseUrl, rename })),
    }),
  ],
});
