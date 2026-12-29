# IGC 3D visualizer

A website that turns an IGC file (GPS track of a paragliding flight) into an interactive 3D map,
with terrain and aerial imagery. The file is processed in the browser and never uploaded.

The user interface is in French. Non-commercial use only.

## Setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env
```

Then set `VITE_CESIUM_ION_TOKEN` in `.env` (see below) and run `npm run dev`.

## Cesium ion token

Terrain and imagery come from [Cesium ion](https://ion.cesium.com/).

1. Create a free Cesium ion account.
2. Open **Access Tokens** and create a token with the `assets:read` scope only.
3. Copy it into `.env` as `VITE_CESIUM_ION_TOKEN`.

`.env` is ignored by Git. Never commit a token: it ends up in the built files, so the public
website needs its own token, restricted to the address of the site.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server (`-- --host` to open it from a phone) |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Automated tests |
| `npm run generate:model` | Build the 3D model in `public/models` |

## Structure

| Folder | Content |
| --- | --- |
| `src/i18n` | French texts and formatting helpers |
| `src/igc` | IGC parsing and flight preparation |
| `src/map` | Cesium viewer, track, altitude calibration, paraglider |
| `src/playback` | Clock and playback controls |
| `src/camera` | Camera modes and gestures |
| `src/ui` | User interface |
| `scripts` | Generator of the 3D model |
| `tests` | Automated tests and sample files |

`src/config.ts` holds every tunable value.
