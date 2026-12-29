# Notes

Deviations from the plan and tuned settings.

## Milestone 0

- The project lives at the root of the `igc-3d-visualizer` repository, instead of an
  `igc-3d-viewer` folder. The package has the same name as the repository.
- The Vite template option `erasableSyntaxOnly` is not used: it forbids the constructor
  parameter properties of `AppError`.
- `vite-plugin-static-copy` 4 keeps the full source path in the output. `rename.stripBase` was added
  to `vite.config.ts`, so that the Cesium files land directly in `cesiumStatic/`.
