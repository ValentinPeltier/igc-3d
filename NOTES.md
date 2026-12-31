# Notes

Deviations from the plan and tuned settings.

## Milestone 0

- The project lives at the root of the `igc-3d` repository, instead of an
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
  - Mouse rotation is 25 % faster (`MOUSE_ROTATE_RATE`). CesiumJS has no public setting for the rotation speed, so
    `src/camera/gestures.ts` changes the private field `_maximumRotateRate`: check it when
    upgrading CesiumJS.
  - Zoom inertia is off. `inertiaZoom` is set to 1, because 0 still leaves a short drift.
  - The map is drawn at the screen density, up to 2 (`MAX_PIXEL_RATIO`), for smoother lines.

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
- The path is also smoothed (`src/igc/smoothPath.ts`), at the request of the owner. IGC files round
  positions to a grid of about 2 m, which drew stairs at low speed. The settings are in
  `DEFAULT_SMOOTHING` in `src/config.ts`.

## Milestone 4

- The altitude offset uses both ends of the flight, not only the takeoff, and keeps the higher one.
  With the takeoff alone, the landings of the three real flights were 13 to 78 m underground,
  because the first GPS altitudes were too high. The offsets are now 54, 55 and 47 m, close to the
  known difference of about 50 m between the two altitude references in France.
- Consequence: the takeoffs float 78, 21 and 11 m above the ground.
  A correction that slid along the flight was tried, then reverted at the request of the owner.
- Horizontal positions were checked from above on the takeoff and landing sites: no shift.

## Milestone 6

- The mouse drags are smoothed by `src/camera/inputSmoothing.ts`, at the request of the owner.
  It replays the real events in small steps, so Cesium keeps doing the camera work.
- The wheel and the pinch share one rule (`src/camera/zoomSteps.ts`), at the request of the owner: each step is a
  share of the distance to the paraglider or to the ground looked at, whichever is closer, so the zoom slows down
  on the way in. The share shrinks from far away (`ZOOM_FAR_M`). Quick notches count no more than slow ones. The
  zoom of CesiumJS is not used, because its lowest speed is too fast from close.
- In the pilot view, each step makes the picture as much larger, whatever the angle of view.
- Tiles are loaded in advance (`src/map/tilePreloader.ts`), at the request of the owner. In one test,
  the view after a turn was complete in 0.6 to 1.2 s, against up to 8 s before. Staying in one place
  loads up to about 75 % more requests.
- The number of tiles kept in memory follows the size of the map (`src/map/tileCache.ts`). With 500 of them
  on a full HD screen, CesiumJS dropped tiles that it still needed and loaded them again, endlessly.
- The camera follows the paraglider as soon as a flight is opened, at the request of the owner. The
  `overview` mode of the plan, which framed the whole track, was removed.
- The camera modes are a class, `CameraModes`, because they need the viewer and the paraglider.
- The zoom stays the same from one view to another. `src/camera/freeZoom.ts` follows the zooms of the free
  camera: its distance to the paraglider also changes when the user moves the map or the paraglider flies away.
- The view that follows can keep its angle to the pilot, at the request of the owner: the camera turns around the
  paraglider as much as its heading does. The user can still turn the view, which then keeps the new angle.

## Milestones 7 and 8

- The seek slider shows the altitude profile of the flight in the colors of the track. The plan asked
  for a plain slider. It follows the frontend-design skill, which the owner asked to use.
- The settings choose the part of the track to show: already flown (default), whole or hidden,
  at the request of the owner. The plan always showed the whole track. The GPU cuts the line at the
  exact playback time (`src/map/trackAppearance.ts`), so nothing is rebuilt during playback.
- The control bar has the same icons on every screen, at the request of the owner: on one line on a computer,
  and with the profile and the time above the buttons on phones and in narrow windows.
- The welcome screen shows the Chartreuse and its real terrain behind the title.
- `warnings.skippedLine` was added for the singular of `warnings.skippedLines`.
- The icons are small SVG outlines (`src/ui/icons.ts`) instead of the Unicode symbols of the plan,
  because the phone of the owner showed the pause symbol as an emoji.
- Double taps are detected with pointer events in recording mode, because Safari on iPhone does not
  reliably send `dblclick` on the map.

## Milestone 9

- Cesium expects models to face +Z, while the plan builds this one facing +X. The root node of the
  model therefore turns by a quarter turn around Y.
- `VelocityOrientationProperty` was replaced by `src/map/flightDirection.ts`. It turned the wing in
  steps of up to 56 degrees at each recorded point, and gave no direction to a paraglider that does
  not move. The direction is now measured over two intervals and changes smoothly between points.

- The model was redrawn at the request of the owner: tapered wing with a real profile and cells,
  branching lines, and a pilot with a pod harness, arms and a helmet. Its origin is under the harness
  instead of the top of the wing, so that the pilot, who carries the GPS, is on the track.

## Requests after milestone 9

All of these come from the owner and are not in the plan.

- Ground speed and flight statistics. IGC files have no air speed. The statistics leave out the time
  on the ground: the flight starts and ends around the first and last moments above `FLYING_SPEED`.
  Altitudes are those of the file, so a wrong first GPS altitude also shows there.
- The settings page covers the whole screen of a phone, and the map then stops being drawn. On a
  computer, the settings and about pages are windows, and the map stays live around them. The settings are kept in `localStorage`, except the
  altitude offset, which belongs to one flight. They replace the smoothing constants of
  `src/config.ts`, which are now the default values.
- The model is a JSON file with its colors in named materials, so `src/map/paragliderModel.ts` changes
  them without a 3D library.
- `src/camera/groundGuard.ts` keeps the camera `CAMERA_GROUND_MARGIN_M` above the ground, or less close to the paraglider. When it follows the
  paraglider, the camera goes up around it, at the same distance.
- The pilot view keeps the horizon level and hides the head. The camera only
  turns, and its zoom changes the angle of view, because the eyes cannot move away from the pilot.
- The origin of the model is at the buttocks of the pilot, where the owner wants the track to arrive: lower than
  the middle of the back, so that less of the paraglider goes into the ground at takeoff.
  The feet are therefore a little under the track.
- The camera looks at the lines, not at the pilot (`Paraglider.findTarget`). CesiumJS enlarges the model from
  far away, so the height of that point follows the size drawn, and moves when the user zooms.
- The altitude profile zooms with a pinch or the wheel. Shift + wheel moves it, and a double click
  shows the whole flight again.
- The model was redrawn a second time, much more realistic, with a classic seated harness instead of
  the pod. Its general shape follows photos of a school harness, without any logo or copied file. The
  bodies and fabrics are distance functions turned into triangles (`scripts/paraglider`), and the
  panels are cut in these triangles. The fabrics that the user cannot recolor share one material,
  colored vertex by vertex, because each material costs a draw call.
- The model uses the glTF extension `KHR_mesh_quantization`, which CesiumJS supports, for a smaller file.
- The model was simplified at the request of the owner: the folds of the fabrics looked like bumps. The
  bodies are now smooth, each arm and leg is one bent tube, and `scripts/paraglider/simplify.mjs` removes
  the vertices that change neither the shape nor the light. Materials were merged to save draw calls.
  From 97,900 triangles and 13 draw calls to about 28,000 and 9.
- The sail and the clothes have no pattern, at the request of the owner: each has the one color chosen in the
  settings. The harness has seams, pockets and a reinforced bottom, all black to go with any color. The hands, the handles of the brakes and the risers are finer than the rest, because
  the pilot view shows them from close.
- All the lines have one color, at the request of the owner. This medium grey was darkened from a light one, which vanished against an overcast sky. A line is always one pixel wide: they
  were made to look finer by letting more of the background through. It shows against the sky and the
  ground, but little against snow. Orange shows everywhere, but looked like the track from afar.
- Touch gestures of the free camera are those of a map: one finger moves, two fingers zoom, turn and
  tilt. They are written in `src/camera/touchGestures.ts`, because CesiumJS cannot tell these gestures
  apart. The touches are held back before CesiumJS sees them.
- On a phone, the sky fills much of the screen. A finger on it turns the view, two fingers on it hold the
  ground lower on the screen, and two fingers on the paraglider hold it rather than the ground behind.
- A double tap followed by a slide zooms with one finger, down to get closer. The recording mode now
  ends when the second tap is released without a slide.
- The flight stops at the landing, unless the setting is off (`src/igc/landing.ts`). The landing is the
  end of the last period of at least `MIN_FLYING_S` spent fast, or climbing or sinking steadily. A
  recording that goes on in a car or a lift is therefore not cut. The time before take-off is kept, at
  the request of the owner.
- The part of the track being drawn (`TRACK_TIP_S`) ends where the pilot is, inside the harness, and never goes
  past them: no gap, at the request of the owner. In the pilot view it stops `PILOT_TRACK_GAP_S` earlier. The
  older turns always stay visible, even in front. The elapsed
  time is also corrected for the perspective in the shader: Cesium draws its lines flat on the screen,
  which moved the end of the track by several metres when the camera was close.
- The time is in the control bar only, next to the altitude profile.
- The bar that showed the vertical speed under the readings was removed.
- The colors are chosen on a color map of the site (`src/ui/colorPicker.ts`), because the picker of
  some phones only offers a few colors. A color can also come from a photo: its dominant color, where
  the middle of the photo weighs more, or the point that the user touches. The photo is not sent.
- The welcome screen offers an invented flight of 50 minutes around Lake Annecy, from the Col de la
  Forclaz: strong thermals, soaring on the Dents de Lanfon, the Tournette, a crossing of the lake and a gentle spiral.
  It is written by `scripts/generateExampleFlight.mjs`, and its height above the ground was checked against the terrain.
- A button of the control bar hides the flight information, until the page is loaded again. With the
  recording mode, only the view and the map credits remain: their licences require them.
- The control bar shows the date of the flight under the time. The view button has a single icon, and the
  buttons that show the flight information and the names of the places are yellow while they are on.
- CesiumJS ignores pointer events in Firefox because of a bug of 2018, so the gestures of the site had no
  effect there: one finger turned the free camera. `src/map/createViewer.ts` turns them on. Test the
  gestures in Firefox too.
- Shift + drag, which tilted the horizon, is off.
- A setting that has no effect because of another one is disabled.

## Map data without a quota

The owner asked for sources without a monthly quota, so Cesium ion was replaced after milestone 9. The
README lists the new sources and what they promise.

- `src/map/terrainProvider.ts` reads the terrain of Mapterhorn. `@macrostrat/cesium-martini` was not
  used: regular grids of 65 x 65 heights, which CesiumJS supports, need no mesh library.
- `@jsquash/webp` is the only new library. The browser could decode the images, but some browsers
  change the colors of a canvas slightly against tracking, and one unit of red is 256 m.
- An image of 512 pixels serves 8 x 8 terrain tiles, so few files are downloaded. It is decoded in a
  worker, to keep the animation smooth.
- The heights are above sea level, not above the ellipsoid. The offsets computed for the altitudes are
  therefore close to 0 instead of 50 m. The offsets listed under milestone 4 are the old ones.
- The IGN layer `HR.ORTHOIMAGERY.ORTHOPHOTOS` has the same photos at every zoom level. The usual one,
  `ORTHOIMAGERY.ORTHOPHOTOS`, changes to a satellite image below level 13, with other colors: the owner saw
  the limit a few kilometres from the paraglider. The HR layer is white outside France, so
  `src/map/imageryProvider.ts` replaces the white parts with the images of the world.
- When the IGN fails, the images of the world replace its photos, without a message.
- One imagery provider chooses between the two sources. With two layers, CesiumJS would stretch a blurry
  IGN image over the better one below.
- Checked with the three real flights and the example flight: the paraglider is 0 to 7 m above the ground
  at both ends. In Austria and Italy the terrain is as good, and the images are blurry close to the ground.
  Thin lines can show between these stretched images.
- Drawing a frame takes about as long as before: 22 ms against 19 ms on average, on one computer with a
  phone-sized window, waiting for the graphics card at each frame. Not measured on a phone.

## Speed

Measured on the example flight, on a computer slowed down 4 times, with a phone-sized window.

- The detail of the map depends on the view (`VIEW_DETAILS`). The pilot view lowers it faster with the
  distance, at the request of the owner: 81 tiles instead of 120 at take-off, 34 instead of 63 later.
- The pilot view does not load other directions in advance. Finding the point under the camera took 15 % of
  the time there.
- Distant terrain uses images twice coarser (`TERRAIN_FULL_DETAIL_LEVEL`), 6.8 to 5.7 MB until the first
  view of the flight is complete.
- The map is only drawn when something changes (`src/map/renderOnDemand.ts`): a paused flight goes from
  every frame to 2 per second. While the video records, every frame is drawn.
- A frame of the map takes the graphics card from the interface, which then stutters. The moves of the pointer
  therefore do not draw it (CesiumJS watches the camera), an input only draws it 10 times a second, and the
  preloading waits while the pointer is used or a page is open. The 3D preview of the gear keeps its context on a
  computer, as a new one froze each opening of the settings for up to 0.3 s.
- While the flight plays, the camera never stops, so the other directions are loaded every 500 ms
  instead of 150 ms, without the track, the names and the paraglider, and not during a gesture. With
  2 antialiasing samples instead of 4 on dense screens, and without order independent translucency,
  playing drew about 85 % more frames in Chromium (Intel integrated GPU, CPU slowed down 4 times).
  Headless Firefox showed no difference. Not measured on a phone.
- While the map moves, a device too slow for all the pixels draws fewer of them (`src/map/sharpness.ts`), and
  the map is sharp again once it stops. If fewer pixels do not make the frames faster, nothing changes.
- From 150 m, the paraglider is a lighter model, made by the same script with fewer triangles.

## Names of the places

- They come from the vector tiles of OpenFreeMap, made from OpenStreetMap. The service has no limit of
  requests, and covers the world, so there is nothing to host or to update. It gives no guarantee.
- `src/places/vectorTile.ts` reads the tiles without a library, as only named points are needed.
- The tiles rank the places of each area. The rank of a summit comes from its altitude and from its
  Wikipedia page, and that of a town from its population. It decides how far the name shows
  (`PLACE_REACH_M`): 50 km for the Dent de Crolles, about 9 km for Lumbin.
- The data has no altitude for villages: it is measured on the terrain and rounded to 10 m.
- The names overlap neither each other nor the panels, and a mountain hides them. This last check is slow,
  so only a few are done at a time.

## Languages

- French browsers get French, and all the others get English, unless the user chose a language. The choice
  has its own key in `localStorage`, so that the default values of the settings do not change it.
- `src/i18n/fr.ts` is the reference: a text missing from `en.ts`, or left there by mistake, fails the type
  check. A test compares the parameters of the texts.
- English uses the British formats: metric units, day before month and a 24-hour clock.
- A new language does not load the page again, at the request of the owner. The elements get a function that
  gives their text (`keepTranslated` in `src/ui/dom.ts`), called again after each change. What also shows
  numbers or dates listens to `onLanguageChange`. The names of the places are read again in the new language.
- At the request of the owner, the welcome screen offers a gear and an "i" besides the files, for the
  settings and the About page. The control bar has the same two icons, on a second line on phones.

## About page

- It says what is kept on the device and what the audience measurement sends. Adding another tool that measures
  or that sets a cookie would make this text false.
- Three tabs: the app (purpose, maps by country, limits), the credits with how to take part, and the controls
  of each view, for a phone or a computer: the one in use is chosen first, from the kind of pointer. A change to a gesture must be reflected in `aboutControls.ts`.
- Checked at the source on 2026-12-29: the lists of Mapterhorn (`attribution.json` for the terrain and the
  images), the description of the IGN layer, and the licences of the libraries.
- Outside France, the images of 11 flying sites stop at level 13, except in Switzerland, where they go up to
  level 19. The terrain stops at level 12 in India, Mexico, Colombia, New Caledonia and Tahiti.
- The IGN has photos of Saint-Pierre too, but `FRENCH_AREAS` leaves this area out.

## Audience measurement

- The owner wants Cloudflare Web Analytics, with a consent banner that complies with the GDPR. The site loads its
  script itself, only after "Accept" (`src/audience.ts`). The automatic injection of Cloudflare Pages must stay
  off in the dashboard: it would load the script without consent.
- It was turned off on 2026-12-31 through the API, by setting `web_analytics_tag` and `web_analytics_token` of the
  `build_config` of the Pages project to null. The site of Web Analytics is kept: the banner uses its token. The
  script left the page online with a new deployment of the same commit, checked on both addresses.
- `public/_headers` also sends `/` with `no-transform`, which Cloudflare says stops an injection on sites behind
  its proxy. Not verified for Pages. Cloudflare may also serve the page uncompressed.
- The banner is on the welcome screen only, and does not block it: it must not cover the controls of a flight on
  a phone. No answer is a refusal, and the site asks again at the next visit. A visitor who arrives by a shared
  link is not asked, so is not measured.
- The banner does not name Cloudflare, at the request of the owner: the CNIL recommendation on trackers (§19)
  lets the identities be at a second level, reached by a link before any choice. "Learn more" opens the About page
  on the text that names it, and must keep doing so.
- Refusing and accepting have the same button. An answer counts for 6 months, as the CNIL advises. The switch of
  the About page changes it. A loaded script cannot be unloaded: a withdrawal applies at the next load.
- The settings, the language, the answers and the offline files are needed by the site: no consent for them.
- The script (version 2026.10.1, read on 2026-12-31) drops the query and the `#` of the addresses it sends, so
  the keys of the shared links stay on the device, and sets no cookie nor storage. `spa` is off: the site has a
  single page.

## Personal data notice

- At the request of the owner, the About page gives their name and e-mail address (`src/ui/privacyNotice.ts`).
- Read on 2026-12-31: the retention of Web Analytics (developers.cloudflare.com/web-analytics/faq) and the
  transfers (cloudflare.com/privacypolicy, which announces a new version on 2027-01-15: read it again then).
  Cloudflare states no fixed retention for the hosting logs.
- The legal bases are those usual for these uses, not checked by a lawyer.
- A request to erase a shared flight is done by hand: delete the key with its identifier in Workers KV.

## Shared flights

- The owner wants a link that a friend can open, at no cost and without a payment card. Workers KV has a free
  plan that refuses the writes over its limits instead of charging (1 GB, 1,000 writes a day, read on
  2026-12-31). R2 offers more room but asks for a card.
- The whole flight in the link needs no server, but a flight of 4 hours takes about 27,000 characters, which
  many messaging apps cut.
- The browser compresses and encrypts the file (AES-GCM), and the key is after the `#` of the link: the host
  keeps bytes that it cannot read. Each file expires after 30 days.
- Against abuse, at the request of the owner: 20 shares per IP address and 60 for the site in 24 hours, and
  1 MB a flight. The counters are in Workers KV, which is not instant, so a burst can go slightly over; an
  exact count would need D1.
- Firefox on Android gets no button to send the link, only to copy it: the owner saw the list of apps come
  back with each new file. Firefox never ends a share there (`navigator.share`), which the page cannot cancel.
- A link carries the flight and the gear of the pilot, at the request of the owner, in a comment line of the
  file. The friend sees that gear without their settings changing, until they choose gear themselves.

## Commits

- Commit titles start with a gitmoji, then an optional scope, such as `✨(igc): parse IGC files` or
  `🎉: set up the project`, instead of the `Milestone N: ...` titles of the plan.

## Sun and clouds

- The terrain is now a `QuantizedMeshTerrainData` built by the worker, with a normal for each point. The
  `HeightmapTerrainData` used before has no normals, so the sun could not light the slopes. The mesh is the
  same grid of 65 x 65 points.
- CesiumJS places the sun, the moon and the stars at the time given to `scene.render`. `src/sky/sky.ts`
  replaces that method to pass the time of the light, which can differ from the time of the flight.
- The owner wants to choose the position of the sun, not an hour. Seen from one latitude, each direction where
  the sun can go belongs to one time of day and one season, so `src/sky/sunPath.ts` turns the point chosen on
  the chart into these two, then into a moment for CesiumJS. They are what is stored: they stay possible for a
  flight at another latitude. A press outside the possible area takes the closest point of its edge.
- At night, the sun is below the horizon, so a soft light from above lights the map. Without it, the relief
  would be black. The moon stays removed: by day it was a black dot.
- The weather comes from Open-Meteo, one request for each opened flight, with the position rounded to 0.1
  degree. Its data is a model, not an observation. The cloud base is estimated from the temperature and the
  dew point in the valley, then raised above the flight.
- The clouds are drawn by one shader on a dome 900 km away, so they can never hide the ground. Their place
  in the sky is computed from their altitude, so they move like real ones when the pilot moves.
- Drawing the clouds costs about 5 ms per frame on an Intel integrated GPU, in a phone-sized window.
  `CLOUD_STEPS` is the setting to lower if a phone is slow.
- The noise texture of the clouds uses `Texture` and `Sampler` of CesiumJS, which are not documented: check
  `src/sky/clouds.ts` when upgrading.
- The files without a date get no request: they have a clear sky and the sun of June. The demo flight is
  invented, but gets the real weather of its date and place: an invented one showed clouds on a clear day.

## Take-off, demo flight and return to Firefox

- The track starts at the take-off run by default (`findTakeoff`, a landing seen backwards), with a setting.
- The invented flight is called "démo" / "demo" everywhere, offered as a link under the file button.
- The dev server has no hot reload (`ws: false`): on Android, Vite reloaded the page on each return to
  Firefox.

## Clouds near the horizon

The clouds were turned off (`SHOWS_CLOUDS`) because they looked wrong on the phone of the owner, and are back
for a new try. Seen from their own height, as by the camera that follows the pilot, or from very far, the
steps along the line of sight drew walls and stripes above the horizon:

- the base of the low clouds stays at least `CLOUD_MIN_ABOVE_CAMERA_M` above the camera, even if the weather
  says lower;
- after 14 to 30 km, the heaps turn into a flat layer, with one reading for each pixel.

This was only checked in Firefox on a computer.

The phone still drew a panel with a sharp edge and stripes at the horizon. The likely cause, not reproduced:
it interpolates the line of sight between the corners of the dome with too little precision. The shader now
computes it from the position of the pixel.

## Take-offs and landings

From the list of sites of the FFVL on data.gouv.fr (Licence Ouverte 2.0): France only. The whole file
(2 MB) is loaded once, when the names are first shown, so no position is sent. ParaglidingEarth, which
covers the world, was down for maintenance on 2026-12-30.

## Video of the flight

The record button makes a video in the browser: Firefox on Android cannot capture the screen. Each frame
of the map is copied to a canvas, and the texts of the statistics and of the map credits, which the
licences require, are drawn over it from where they are on the page. The preloading of the tiles stops
meanwhile, as its renderings would appear in the video. The former recording mode, which only hides the
interface, is now named full screen.

The map is copied no more often than the video takes frames, so that a screen that draws 60 times a
second does not copy half of them for nothing.

The first time, the record button explains that what is done on the screen shows in the video. The
explanation comes back until the user presses "Don't show again", which is kept in the browser.

The video can also be square, 4:3, 3:4, 16:9 or 9:16. The map then takes that shape on the screen,
above the control bar, with black around: what is seen is what is recorded, and nothing is cut off. It is drawn
with enough pixels for the standard size of the format, even in a small frame. Over a small frame, the panels are
drawn smaller.

The record button first asks whether to show the statistics, the altitude profile and the time, and
remembers the answer. The statistics are the top panel, with its details when they are open, even if the
user hid it. The profile and the time are drawn from the flight itself, not from the control bar: the
profile is the one of the whole flight. `videoFrame.ts` composes the picture and `videoFile.ts`
encodes it.

The owner wants MP4 files only. Firefox cannot record them, and has no video encoder at all on Android, so
`h264-mp4-encoder` does it in WebAssembly, or with the encoder of the device where that is faster. When it is
late, frames are left out and the others last longer: the video keeps the right speed.

## Loading

- `src/boot.ts` shows a loader, then loads `main.ts` and CesiumJS. At the request of the owner, the loader
  stays until the map has a coarse version of its first view (`LOADER_DETAIL_FACTOR`) and the paraglider of the welcome screen is drawn, at
  most `LOADER_MAX_MS` after the engine, then fades into the site in `LOADER_FADE_MS`. It replaces a welcome screen with its buttons off, shown meanwhile.
- Its bar follows real steps, weighted in `LOADING_WEIGHTS`: the engine, then the tiles and the paraglider.
  The engine counts all at once, because the browser does not tell the progress of an imported script:
  until then, the bar stays at 0 %, with a light sweeping over it.
- When the site cannot work, a screen says why (`src/ui/failureScreen.ts`): no 3D, engine not loaded or
  unreadable, or a crash. A browser that cannot run the script of the site gets it from a few lines of old
  JavaScript, added to the page by `scripts/startupFailurePlugin.ts`.
- CesiumJS is in its own file, which a new version of the site does not change unless it uses other parts of
  it.
- `@spz-loader/core`, a decoder of Gaussian splats that CesiumJS always bundles, is replaced by an empty
  function: 90 KB less to download, compressed.
- Only the files of CesiumJS that the site can load are copied, under a folder named after its version, so
  that the browser can keep them. Check this list in `vite.config.ts` when using a new feature of CesiumJS,
  or when upgrading it: a missing file only shows at run time.
- Using `CesiumWidget` of `@cesium/engine` instead of `Viewer` would drop the widgets the site hides. Not
  done: the type `Viewer` is used all over the code.
- Cloudflare does not compress `.gltf` and `.igc` files by itself, hence their types in `public/_headers`.
  Check after the first deployment that they arrive compressed.

## Harness models

- `scripts/generateHarnessModels.mjs` writes one file per harness, in `public/models/harnesses/`: the pilot and
  the harness, without wing, lines nor helmet. They share their axes, origin, carabiners and riser positions
  with the other files, so that they line up. The head does not move either.
- The harnesses and their colorways are listed in `src/gear/harnesses.ts`. The settings offer them.
- The shapes and colors follow the photos of the makers, without their logos. The colorways are those sold on
  2026-12-30, and the color codes are estimated from the photos. No photo of the Black and Sand versions of the
  Access 3 was found: those two are guesses.
- The Neo String 3.0, a string harness, is listed with the seated ones: a sling of thin fabric and a cradle
  under each thigh, without protector nor reserve handle. It is sold in one color, white. The owner asked for
  no accelerator on it: its file draws none, and the site hides the one of the risers (`speedMaterial`).
- A cocoon draws no legs nor boots: its pod hides them.
- The risers are in the files of the wings. The harness files stop at the carabiners, and take the speed cord
  from the point where the one of the wing ends.
- The jacket, trousers, gloves and boots have their own materials, for the user to color each of them.

## Wing models

- `scripts/generateWingModels.mjs` writes one file per wing in `public/models/wings/`, and a lighter one for far
  away: the sail, the lines and, seen from close, the risers. They are drawn with the files of the harnesses, on
  the same axes, origin and carabiners. The wings and their colorways are listed in `src/gear/wings.ts`.
- The risers follow the wing, the user does not choose them: two-line, three-line or parakite, in
  `scripts/paraglider/wings/risers.mjs`.
- Each part that a colorway paints has its own material. The parts differ from one wing to another.
- Span, chord and cells are those of a middle size on the websites of the makers. Line lengths are published for
  the Sola and the Rowdy only: the others are 61 % of the span. Two-liners and parakites have two rows of lines.
- The patterns are traced from the renders of the makers on 2026-12-30, without their logos. Some undersides and
  color codes are estimated, in particular the Burgundy colorway of the Moustache, read on a photo in flight.
- The parakites are the Ozone Vapor, the Phi Rowdy and the Flare Moustache 2. They have no EN class.

## Helmet models

- `scripts/generateHelmetModels.mjs` writes one file per helmet, in `public/models/helmets/`: the shell with its
  ear pads, strap and visor, in a node named `helmet`. The files of the harnesses have the head and the glasses,
  so that any helmet goes with any harness.
- Four shapes: a jet helmet, a full face, a half jet with a short visor and a competition
  helmet with a tail. The owner chose them from pictures. The full face and the
  competition helmet follow photos of the Charly Insider and No Limit: each is one surface through cross sections
  (`scripts/paraglider/helmets/loft.mjs`), since shapes melted together left kinks. The shell takes any color, and there is no logo.

## Gear menu

- The site puts the files of the wing, the harness and the helmet in one glTF model, so that the paraglider stays
  one entity. It then paints it: the colorway of the maker for the wing and the harness, free colors for the
  helmet, the jacket, the gloves, the trousers and the boots.
- The single model of before (`paraglider.gltf`) is gone, with its four colors. The colors chosen for it are
  forgotten, except the one of the helmet.
- The pods hide the legs: the settings then hide the colors of the trousers and of the boots.
- The gear and the colors have their own tab. How the 3D paraglider is drawn moved to the general tab, which only held
  the language.
- The gear tab has a 3D preview, a second CesiumJS widget without globe nor sky. It exists only while it is on
  the screen, since phones allow few 3D contexts. Its gestures are the ones of the map, in `previewGestures.ts`.
  Each part of the gear frames its own part of the pilot (`PREVIEW_FRAMES`).
- A paraglider circles in the landscape behind the welcome screen, in the outfit of the settings. It is drawn on
  a canvas of its own, whose camera copies that of the map: the map then does not draw again at each frame. It
  moves and changes size with the view. It is always drawn 20 times larger than life, whatever the settings of the
  size. Mountains do not hide it. While it flies, the map skips its slow
  redraw, which made it stutter.
- The skin of the face is chosen among eight tones (`SKIN_TONES`), the neck gaiter takes any color.
- The gloves can be taken off, and the sleeves and the legs cut short. The files hold both the clothes and the
  bare limbs (`limbs.mjs`), and the site hides what is not worn, so no model is made in the browser. Bare hands
  are the gloved ones without their cuffs, painted with the skin tone.

## Choice of the wing

- The list shows all the wings each time the settings open, without any filter: the owner asked for it.
- The search, the class and the brand combine. The owner wants neither a button to drop the filters nor a number
  beside each brand.
- The brand is the first word of the name, except for the makers listed in `src/gear/wingSearch.ts`, whose name
  holds a space.
- On a phone, the preview stops staying in place from the search until a wing is chosen: with the keyboard open,
  it would leave no room for the results.
- The gear tab has three levels: what is chosen and its colors on the only lifted card, the search and filters
  only outlined, and the models as rows under their count. Full yellow is for what is chosen, not for a filter.
- The brand is picked in a combobox drawn by the site (`src/ui/combobox.ts`), as the owner asked: it narrows as
  one types, and `datalist` differs too much between browsers.

## Pilot in a cocoon

The back leans 22° further than in a seat. The hands stay on the brakes, so the wing files do not change: only the
upper arms take another length. The head moves back and down with the neck: the helmet, the eyes of the pilot view
and the preview of the helmet move by `POD_HEAD_SHIFT`, which a test compares with the drawing. The cockpit stops
a little under the top of the tail, so that the pilot view sees further down.

## Installable app

- `public/manifest.webmanifest` and `public/icons` let the browser install the site. The icons are drawn from
  `public/favicon.svg`: the maskable and Apple ones have a square background and a smaller drawing.
- The service worker (`src/pwa/serviceWorker.ts`) is written without a library. The build adds to it the list of
  its files (`scripts/serviceWorkerPlugin.ts`). The development server has none.
- Offline, the app opens and replays a flight, without the map services: they are left to the browser. A 3D model
  or the demo flight is only there if it was used before.
- A new version of the worker waits for every tab to close, so that an open page keeps its own scripts. The page
  itself is asked from the network first.

## Introduction with the first flight

- A welcome and five steps, in a window over the first flight that opens: a file or the demo.
- The About page opens it again at any time.
- A last step on phones and tablets tells how to install the site, unless it already runs as an app. It reads the
  user agent: no feature tells that a browser can install, as Firefox and Safari have no event for it.
- Skipped, finished or closed with Escape, it does not show again. The browser keeps this apart from the settings,
  so that their file does not carry it to another device.

## Asymmetric wing patterns

Most wings mirror one half of their pattern, so their `designs.mjs` entry only draws the right one. The wings
of Sky Paragliders carry a large S across both halves: their entries are marked `asymmetric`, and their
outlines run from the left tip (-1) to the right tip (1).
