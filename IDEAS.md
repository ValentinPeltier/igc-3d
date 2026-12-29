# Ideas

Ideas that are not part of the plan, and not implemented. The owner asked for both on 2026-12-29, in
this order.

## Replace Cesium ion with Mapterhorn and IGN

Accepted by the owner: only sources without a monthly quota, or self-hosted, for a non-commercial use.

### Goal

Remove the monthly quotas of Cesium ion (1,000 imagery sessions and 15 GB on the free plan) and the
token that has to stay readable in the browser. CesiumJS stays: it is free and has no quota. Only the
two data sources change.

| Data | Today | After |
| --- | --- | --- |
| Terrain | Cesium World Terrain | [Mapterhorn](https://mapterhorn.com/data-access/), online |
| Imagery | Cesium ion aerial imagery | IGN aerial photos (Géoplateforme), online |

On 2026-12-29 the usage was 44 sessions and 50 MB, mostly from development, so there is no hurry. The
idea becomes useful if the site is shared widely.

### Known facts

Tiles marked "tested" were requested once, around Mont Blanc, on 2026-12-29.

- Terrain: `https://tiles.mapterhorn.com/{z}/{x}/{y}.webp`, 512 px, lossless WebP, Terrarium encoding
  (`height = red * 256 + green + blue / 256 - 32768`). Tested: zooms 12 to 17 answer there, without a
  key, and other websites may load them (CORS). A tile weighs 100 to 170 KB.
- Worldwide coverage goes to zoom 12. Higher zooms depend on the region. In France, the
  [sources](https://download.mapterhorn.com/attribution.json) are the IGN models LiDAR HD (0.5 m) and
  RGE ALTI (1 m and 5 m), under Licence Ouverte 2.0.
- Imagery: WMTS at `https://data.geopf.fr/wmts`, layer `ORTHOIMAGERY.ORTHOPHOTOS`, style `normal`,
  `image/jpeg`, matrix set `PM`. Tested: works without a key up to zoom 19, and zoom 20 is missing.
  CesiumJS reads it with `WebMapTileServiceImageryProvider`.
- IGN [exempts tiled images](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/limites-d-usage/)
  from its rate limits. Mapterhorn states no limit, which is not a promise of unlimited use.

### Drawbacks

- IGN covers France only. Flights abroad need another source of images, often less detailed.
- CesiumJS cannot read Mapterhorn terrain directly. An adapter such as
  [`@macrostrat/cesium-martini`](https://github.com/davenquinn/cesium-martini) (1.6.0, ISC license) has
  to build the meshes in the browser. It is a new dependency, and its README says that
  high-resolution tiles are supported but not well tested.
- There is no guarantee of service for a free public server.

### To check first

1. Speed on a phone: the adapter does work that Cesium ion does in advance.
2. 512 px Terrarium tiles with the adapter, and visible cracks or steps between tiles.
3. Altitude reference. The highest point of the Mont Blanc tile reads 4,806 m, which suggests heights
   above sea level, while Cesium World Terrain uses the ellipsoid, about 50 m higher in France.
   Mapterhorn does not document it. The automatic altitude offset should then be close to 0 m.
4. Credits to display for [Mapterhorn](https://mapterhorn.com/attribution/) and its sources, including IGN.

### Steps

1. Build a prototype with the three real flights, and compare it with the current site on a computer
   and a phone. Stop here if it is not smooth.
2. Replace the terrain and imagery in `src/map/createViewer.ts`, and the credits.
3. Check `src/map/altitudeCalibration.ts` and `src/map/tilePreloader.ts` with the new sources.
4. Choose what to show outside France.
5. Remove the token from the code, `.env.example` and the README.

### Self-hosting

Possible later, by region only. `pmtiles extract --bbox=...` cuts an area out of the Mapterhorn files.
The whole terrain is [9.8 TiB](https://oliverwipfli.ch/mapterhorn-update-2026-04-14/).

## Names of the summits, passes and other points of interest

After the migration above: a button shows the names and altitudes of the summits, passes and other
points around the flight. The most important ones come first, and more appear when zooming in.
Villages and towns are all wanted too. To check on the flight of 21 August 2026: Dent de Crolles with its
altitude, Lumbin and Saint-Hilaire-du-Touvet, a village that is now part of a larger municipality.
