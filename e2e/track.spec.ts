import { choose, control, expect, openFlight, seek, test } from './support/app';
import { countChangedPixels, readTrack } from './support/viewer';

const FLOWN = 'Trace parcourue';
const FULL = 'Trace entière';
const HIDDEN = 'Trace masquée';
/** Longer than any flight. */
const DAY_S = 86_400;

test('the track is drawn as far as flown, whole or not at all', async ({ page }) => {
  await openFlight(page);
  await seek(page, 100);
  await expect(control(page, `Trace, ${FLOWN}`)).toBeVisible();
  await expect.poll(() => readTrack(page)).toEqual({ isShown: true, visibleSeconds: 100, currentSeconds: 100 });
  await seek(page, 40);
  await expect.poll(async () => (await readTrack(page)).visibleSeconds).toBe(40);

  await choose(page, 'track', FULL);
  await expect.poll(async () => (await readTrack(page)).visibleSeconds).toBeGreaterThan(DAY_S);
  await choose(page, 'track', HIDDEN);
  await expect.poll(async () => (await readTrack(page)).isShown).toBe(false);
  await choose(page, 'track', FLOWN);
  await expect.poll(() => readTrack(page)).toMatchObject({ isShown: true, visibleSeconds: 40 });
});

test('the choice shows on the map, and stays on the device', async ({ page }) => {
  await openFlight(page);
  await seek(page, 120);
  await choose(page, 'track', HIDDEN);
  expect(await countChangedPixels(page, () => choose(page, 'track', FULL))).toBeGreaterThan(200);
  await openFlight(page);
  await expect(control(page, `Trace, ${FULL}`)).toBeVisible();
  await expect.poll(async () => (await readTrack(page)).visibleSeconds).toBeGreaterThan(DAY_S);
});

test('in the pilot view, the line stops behind the pilot, even for the whole track', async ({ page }) => {
  await openFlight(page);
  await seek(page, 100);
  await choose(page, 'track', FULL);
  await choose(page, 'camera', 'Vue du pilote');
  await expect.poll(async () => (await readTrack(page)).visibleSeconds).toBe(99);
  await choose(page, 'camera', 'Caméra libre');
  await expect.poll(async () => (await readTrack(page)).visibleSeconds).toBeGreaterThan(DAY_S);
});
