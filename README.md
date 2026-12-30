# IGC 3D

IGC 3D replays a paragliding flight in its landscape, from the GPS track of an IGC file. It runs in the
browser, on a phone or on a computer, in French and in English.

![A yellow paraglider above a lake, with its track, the altitude profile and the controls](docs/follow-view.jpg)

## What it does

- Shows the flight over 3D terrain and aerial photos, with the sun at its real place for the date and time.
- Plays the flight at the speed you choose, with an altitude profile colored by the climb rate to move in time.
- Offers three cameras: one that follows the paraglider, the view from the eyes of the pilot, and a free one.
- Shows the altitude, the vertical speed and the ground speed at each moment, then statistics of the flight and
  what the file says about the pilot, the wing and the instrument.
- Smooths the track, corrects the altitude jumps of the GPS, and starts at take-off and stops at landing.
- Names the summits, passes, lakes, towns and villages, and the take-offs and landings of France.
- Lets you choose the colors of the wing, the harness, the helmet and the clothes, also from a photo.
- Records the replay as an MP4 video.
- Exports the settings to a JSON file, to import them on another device.

A demo flight, which is invented, lets you try it without a file.

<img src="docs/pilot-view-phone.jpg" alt="The view of the pilot on a phone, with the risers and the knees" width="260">

## Privacy

The IGC file is read in the browser and never uploaded. The site only asks the map services below for the
images, the terrain and the names of the places you look at.

## Setup

Requires Node.js 22.17 or later.

```bash
git clone https://github.com/ValentinPeltier/igc-3d.git
cd igc-3d
npm install
npm run dev
```

Then open the address that the command shows. No account, key or token is needed.

## Map data

| Data | Source | Known limits, read on 2026-12-29 |
| --- | --- | --- |
| Terrain, worldwide | [Mapterhorn](https://mapterhorn.com/faq/) | No rate limit today, and no promise for the future |
| Photos of France | [IGN, Géoplateforme](https://cartes.gouv.fr/cgu/?lang=fr) | Tiles are exempt from the rate limits |
| Weather of the flight, for the clouds | [Open-Meteo](https://open-meteo.com/en/terms) | Non-commercial use, below 10,000 requests a day |
| Names of places | [OpenFreeMap](https://openfreemap.org/), from OpenStreetMap | No limit of requests |
| Take-offs and landings, in France | [FFVL, on data.gouv.fr](https://www.data.gouv.fr/) | Licence Ouverte 2.0 |
| Images elsewhere | [Mapterhorn](https://mapterhorn.com/attribution): Sentinel-2, 10 m per pixel, and swisstopo photos in Switzerland | Same as the terrain |

These are free public services, without any guarantee of availability. Their credits must stay on the map.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server (`-- --host` to open it from a phone) |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests |
| `npm run test:e2e` | Tests in a browser, on the production build |
| `npm run generate:wings` | Build the models of the wings in `public/models/wings` |
| `npm run generate:harnesses` | Build the models of the pilot in each harness |
| `npm run generate:helmets` | Build the models of the helmets |

The browser tests need their own browsers, installed once with
`npx playwright install firefox chromium --only-shell`.

## Structure

| Folder | Content |
| --- | --- |
| `src/i18n` | French and English texts, choice of the language, formatting helpers |
| `src/igc` | IGC parsing and flight preparation |
| `src/map` | Cesium viewer, track, altitude calibration, paraglider |
| `src/places` | Names and altitudes of the summits, passes, towns and villages |
| `src/sky` | Sun, night and clouds of the day of the flight |
| `src/playback` | Clock and playback controls |
| `src/camera` | Camera modes and gestures |
| `src/ui` | User interface |
| `src/video` | Video of the flight |
| `src/boot.ts` | Shows the welcome screen while the 3D engine loads |
| `public` | Files served as they are: 3D model, demo flight, headers of the hosting |
| `scripts` | Generators of the 3D model and of the demo flight, and the stub of an unused decoder |
| `tests` | Unit tests and sample files |
| `e2e` | Tests in Firefox and Chromium, with invented flights and without the map services |

`src/config.ts` holds every tunable value. [NOTES.md](NOTES.md) explains the technical choices.

## Hosting

`dist/` is a static site, with no server code. Cloudflare Pages puts the `production` branch online: build
command `npm run build`, output folder `dist`. The work happens on `develop`. `.node-version` chooses Node.js, and `public/_headers` sets the caching. The build is
far from the limits of the free plan (25 MiB a file, 20,000 files). The site must be at the root of its domain.

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to take part.

## License

[MIT](LICENSE): anyone may use, change and share this project, also for commercial purposes, as long as the
copyright notice stays. The libraries, the maps and the data keep their own licenses and terms, listed on the
"About" page of the site. The free access to Open-Meteo is only for
non-commercial use.
