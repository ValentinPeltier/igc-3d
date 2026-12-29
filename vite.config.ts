import { viteStaticCopy } from 'vite-plugin-static-copy';
import { configDefaults, defineConfig } from 'vitest/config';

const cesiumSource = 'node_modules/cesium/Build/Cesium';
const cesiumBaseUrl = 'cesiumStatic';
// The plugin keeps the source folders by default: drop node_modules/cesium/Build/Cesium.
const rename = { stripBase: cesiumSource.split('/').length };

export default defineConfig({
  define: { CESIUM_BASE_URL: JSON.stringify(`/${cesiumBaseUrl}`) },
  worker: { format: 'es' },
  // Its WebAssembly file is found from the place of its script, which the optimizer would move.
  optimizeDeps: { exclude: ['@jsquash/webp'] },
  // Other working copies of the project live there. The path starts at this copy, because each of them
  // also uses this file.
  // Without `ws: false`, Firefox on Android reloads the page on each return to it: it cuts the connection
  // of the hot reload, and Vite reloads once it is back. Reload by hand after a change.
  server: { ws: false, watch: { ignored: [`${import.meta.dirname}/.claude/**`] } },
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
  plugins: [
    viteStaticCopy({
      targets: [
        { src: `${cesiumSource}/ThirdParty`, dest: cesiumBaseUrl, rename },
        { src: `${cesiumSource}/Workers`, dest: cesiumBaseUrl, rename },
        { src: `${cesiumSource}/Assets`, dest: cesiumBaseUrl, rename },
        { src: `${cesiumSource}/Widgets`, dest: cesiumBaseUrl, rename },
      ],
    }),
  ],
});
