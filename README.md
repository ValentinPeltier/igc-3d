# IGC 3D

IGC 3D replays a paragliding flight in its landscape, from the GPS track of an IGC file. It runs in the
browser, on a phone or on a computer, in French and in English.

![An orange paraglider above a mountain ridge, with its track, the altitude profile and the controls](docs/follow-view.jpg)

## What it does

### Flight and landscape

- Shows the flight over 3D terrain and aerial photos.
- Places the sun as it was at the date and time of the flight, or where you choose.
- Draws the clouds from the weather of that day, or in the amount you choose.
- Names the summits, passes, lakes, towns and villages, and the take-offs and landings of France. You choose
  which kinds show.

### Replay

- Plays the flight from 1× to 120×, with an altitude profile colored by the climb rate to move in time and to zoom
  into a part of the flight.
- Offers three cameras: one that follows the paraglider and can keep the same angle to the pilot, the view from
  the eyes of the pilot, and a free one.
- Draws the track flown so far, the whole track, or none.
- Shows the altitude, the vertical speed and the ground speed at each moment. The statistics add the height above
  the ground, the figures of the flight and what the file says about the pilot, the wing and the instrument.
- Goes full screen, and records the replay as an MP4 video, with the statistics, the altitude profile and the time
  if you want them, in the shape of the screen or as a square, 4:3, 3:4, 16:9 or 9:16.

### Track

- Smooths the track, corrects the altitude jumps of the GPS and matches the altitude to the terrain.
- Starts at take-off and stops at landing.
- Lets you change these corrections in the settings.

### Paraglider and pilot

- Offers more than 200 wings from 18 brands, from EN A to CCC, parakites and wings without an EN class, to
  search by name and to filter by class and brand. Also 8 harnesses, pods or seated, and 4 helmets, all shown in
  a 3D preview.
- Lets you choose the colors of the wing, the harness, the helmet and the clothes, also from a photo, as well as
  the skin and the neck gaiter. The helmet is glossy or matte, and you can take off the gloves or wear short
  sleeves or shorts.
- Leans the paraglider as in flight, and enlarges it up to 200 times to keep it visible.

### On your device

- Shares a flight with a link, which anyone can open for 30 days, with the gear shown and without the names that
  the file holds.
- Keeps your settings on the device, and copies them to another one with a JSON file.
- Installs as an app, and opens without a network. The map still needs one.
- Presents its main features when the first flight opens. You can skip this introduction, and see it again from
  the "About" page. On phones and tablets, it also tells how to install the app.
- Explains the controls of a computer and of a phone on its "About" page.

A demo flight, which is invented, lets you try it without a file.

<img src="docs/pilot-view-phone.jpg" alt="The view of the pilot on a phone, with the legs and the track ahead" width="260">

## Privacy

The IGC file is read in the browser. It is only uploaded if you create a link to share the flight: it is then
compressed and encrypted on your device, and kept 30 days by the host, which cannot read it. The key is in the
link and is never sent to the server. A fingerprint of your IP address is then kept 24 hours to limit abuse.
The site needs no account and sets no cookie. It asks the services below for the images, the terrain and the
names of the places you look at, and for the weather on the day of the flight, with a position rounded to about
10 km. Visits are counted by Cloudflare Web Analytics only if you accept it. The "About" page has the details.

## Setup

Requires Node.js 22.17 or later.

```bash
git clone https://github.com/ValentinPeltier/igc-3d.git
cd igc-3d
npm install
npm run dev
```

Then open the address that the command shows. No account, key or token is needed.

## Sharing

The links need a [Workers KV](https://developers.cloudflare.com/kv/) namespace bound to the Pages project under
the name `FLIGHTS` (Settings, Bindings), followed by a new deployment. Without it, and with the development
server, the rest of the site works but no link can be created.

Each sender can create 20 links in 24 hours, and the whole site 60 (`src/share/shareLimits.ts`). The window of
sharing tells how many are left.

## Map data

| Data | Source | Known limits, read on 2026-12-29 |
| --- | --- | --- |
| Terrain, worldwide | [Mapterhorn](https://mapterhorn.com/faq/) | No rate limit today, and no promise for the future |
| Photos of France | [IGN, Géoplateforme](https://cartes.gouv.fr/cgu/?lang=fr) | Tiles are exempt from the rate limits. If it fails, the images of the world show |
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

The three `generate:` commands use every core. To build some models only, name them after `--`, as in
`npm run generate:harnesses -- gin-verso-4`.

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
| `src/gear` | Wings, harnesses, helmets and clothes to choose from |
| `src/playback` | Clock and playback controls |
| `src/camera` | Camera modes and gestures |
| `src/ui` | User interface |
| `src/video` | Video of the flight |
| `src/share` | Links that share a flight |
| `functions` | Cloudflare Pages Functions that keep the shared flights |
| `src/pwa` | Service worker, to open the app without a network |
| `src/settings.ts`, `src/settingsFile.ts` | Choices of the user, and the file that copies them |
| `src/boot.ts` | Shows the loader until the site is ready |
| `public` | Files served as they are: 3D models, demo flight, headers of the hosting |
| `scripts` | Generators of the 3D models and of the demo flight, and the stub of an unused decoder |
| `tests` | Unit tests and sample files |
| `e2e` | Tests in Firefox and Chromium, with invented flights and without the map services |

`src/config.ts` holds every tunable value. [NOTES.md](NOTES.md) explains the technical choices.

## Support the project

IGC 3D is free. If you enjoy it and want to make a donation, you can buy me a coffee.

<a href="https://buymeacoffee.com/valentinpeltier"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy me a coffee" height="50"></a>

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to take part.

## License

[MIT](LICENSE): anyone may use, change and share this project, as long as the
copyright notice stays. The libraries, the maps and the data keep their own licenses and terms, listed on the
"About" page of the site. The free access to Open-Meteo is only for
non-commercial use.
