# Notes

Deviations from the plan and tuned settings.

## Milestone 0

- The project lives at the root of the `igc-3d-visualizer` repository, instead of an
  `igc-3d-viewer` folder. The package has the same name as the repository.
- The Vite template option `erasableSyntaxOnly` is not used: it forbids the constructor
  parameter properties of `AppError`.
- `vite-plugin-static-copy` 4 keeps the full source path in the output. `rename.stripBase` was added
  to `vite.config.ts`, so that the Cesium files land directly in `cesiumStatic/`.

## Milestone 1

- The type definitions of `ImageryLayer.fromWorldImagery` lack the `style` option (CesiumJS 1.148).
  `ImageryLayer.fromProviderAsync(createWorldImageryAsync({ style }))` is used instead: it is what
  `fromWorldImagery` does internally.
- Settings tuned after the first phone test:
  - Pinch zoom is three times faster (`TOUCH_ZOOM_FACTOR`) and mouse rotation 50 % faster
    (`MOUSE_ROTATE_RATE`). CesiumJS has no public setting for the rotation speed, so
    `src/camera/gestures.ts` changes the private field `_maximumRotateRate`: check it when
    upgrading CesiumJS.
  - Zoom inertia is off. `inertiaZoom` is set to 1, because 0 still leaves a short drift.
  - The map is drawn at the screen density, up to 2 (`MAX_PIXEL_RATIO`), for smoother lines.
- Milestone 6 must keep these settings when it restores the default Cesium gestures.

## Milestone 3

- GPS altitude errors are corrected now, at the request of the owner, instead of later. The step is
  in `src/igc/smoothAltitude.ts`, called by `prepareFlight` once the altitude source is known. The
  raw points of `parseIgc` are unchanged. The thresholds are in `src/config.ts` (`SPIKE_...`).
- Shape of the errors in the three real flights provided: the altitude jumps by 50 to 280 m in one
  second, then returns in 3 to 10 s, slower and slower. Horizontal positions are fine.
- Check against the barometer, which the correction does not use: on the longest flight, 99 % of the
  vertical speeds are within 1.7 m/s of the barometer after correction, against 18.8 m/s before.
- Real flights are kept in `flights.local/`, which Git ignores because they hold personal data. The
  automated tests use synthetic errors with the same shape.

## Commits

- Commit titles follow Conventional Commits with a gitmoji as the scope, such as
  `feat(✨): parse IGC files`, instead of the `Milestone N: ...` titles of the plan.
