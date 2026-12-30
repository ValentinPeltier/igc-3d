// Stands for @spz-loader/core in the build (see vite.config.ts). CesiumJS always bundles this decoder of
// Gaussian splats, 240 KB, and the site shows none.
export function loadSpz() {
  throw new Error('Gaussian splats are not supported.');
}
