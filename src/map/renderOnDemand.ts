import { JulianDate, type Viewer } from 'cesium';
import { RENDER_AFTER_INPUT_MS, RENDER_IDLE_INTERVAL_MS, RENDER_INPUT_INTERVAL_MS } from '../config';

/*
 * What may change the map without moving the camera or the time: settings, buttons, keys. Not the moves of the
 * pointer nor the wheel: they only change the map through the camera, which CesiumJS watches, and drawing it
 * while the pointer crosses the interface makes the interface slow.
 */
const INPUT_EVENTS = [
  'pointerdown',
  'pointerup',
  'keydown',
  'click',
  'input',
  'change',
  'resize',
  'visibilitychange',
];

/**
 * Draws the map only when something may have changed, instead of at each frame: a paused flight then
 * costs a phone almost nothing. `isAlwaysNeeded` is true while a video records the frames.
 *
 * CesiumJS already draws again when the camera moves or data arrives. After an input, the map is only drawn a
 * few times a second, to leave the graphics card to the animations of the interface. A slow redraw stays, for what it
 * would miss, unless `mustStaySmooth`: it takes long enough on a phone to make an animation stutter.
 */
export function renderOnDemand(
  viewer: Viewer,
  isAlwaysNeeded: () => boolean,
  mustStaySmooth: () => boolean,
): void {
  const { scene, clock } = viewer;
  const drawnTime = new JulianDate();
  let inputMs = 0;
  let drawnMs = 0;
  scene.requestRenderMode = true;
  // The time given to the rendering is that of the light (`src/sky/sky.ts`), not of the flight.
  scene.maximumRenderTimeChange = Infinity;
  for (const type of INPUT_EVENTS) {
    const noteInput = () => {
      inputMs = performance.now();
    };
    window.addEventListener(type, noteInput, { capture: true, passive: true });
  }
  clock.onTick.addEventListener(() => {
    const nowMs = performance.now();
    const sinceDrawnMs = nowMs - drawnMs;
    if (
      !JulianDate.equals(clock.currentTime, drawnTime) ||
      !scene.globe.tilesLoaded ||
      (nowMs - inputMs < RENDER_AFTER_INPUT_MS && sinceDrawnMs >= RENDER_INPUT_INTERVAL_MS) ||
      (sinceDrawnMs >= RENDER_IDLE_INTERVAL_MS && !mustStaySmooth()) ||
      isAlwaysNeeded()
    ) {
      JulianDate.clone(clock.currentTime, drawnTime);
      drawnMs = nowMs;
      scene.requestRender();
    }
  });
}
