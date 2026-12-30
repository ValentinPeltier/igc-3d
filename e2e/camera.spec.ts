import type { Page } from '@playwright/test';
import {
  choose,
  chooseFile,
  control,
  DETAILED_FLIGHT,
  expect,
  openFlight,
  seek,
  test,
  turnWheel,
  waitForRest,
} from './support/app';
import { readCamera } from './support/viewer';

const FOLLOW = 'Suivre le parapente';
const PILOT = 'Vue du pilote';
const FREE = 'Caméra libre';
const LOCK = 'Garder le même angle par rapport au pilote';
const UNLOCK = 'Ne plus garder le même angle par rapport au pilote';
const RECENTER = 'Recentrer sur le parapente';

const readDistance = async (page: Page) => (await readCamera(page)).distanceM;
const readFieldOfView = async (page: Page) => (await readCamera(page)).fieldOfViewDeg;
const readOffCenter = async (page: Page) => (await readCamera(page)).offCenterDeg;

/** Difference between two angles, from 0 to 180. */
const gapBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Expects the camera to be as far from the paraglider as before, within a few percents. */
const expectDistance = (page: Page, distance: number) =>
  expect.poll(async () => Math.abs((await readDistance(page)) / distance - 1)).toBeLessThan(0.05);

test('a flight opens in the follow view, looking at the paraglider', async ({ page }) => {
  await openFlight(page);
  await expect(control(page, `Caméra, ${FOLLOW}`)).toBeVisible();
  await expect.poll(() => readOffCenter(page)).toBeLessThan(5);
  const distance = await waitForRest(() => readDistance(page));
  await seek(page, 100);
  await expectDistance(page, distance);
  await expect.poll(() => readOffCenter(page)).toBeLessThan(5);
});

test('recentering is for the free camera, and the angle for the follow view', async ({ page }) => {
  await openFlight(page);
  await expect(control(page, RECENTER)).toBeHidden();
  await expect(control(page, LOCK)).toBeVisible();
  for (const [mode, recenters, locks] of [
    [PILOT, false, false],
    [FREE, true, false],
    [FOLLOW, false, true],
  ] as const) {
    await choose(page, 'camera', mode);
    await expect(control(page, RECENTER)).toBeVisible({ visible: recenters });
    await expect(control(page, LOCK)).toBeVisible({ visible: locks });
  }
});

test('recentering brings the free camera back to the paraglider, as close as before', async ({ page, press }) => {
  await openFlight(page);
  await seek(page, 0);
  const distance = await waitForRest(() => readDistance(page));
  await choose(page, 'camera', FREE);
  await seek(page, 120);
  // The paraglider flies away, and the free camera stays.
  await expect.poll(() => readOffCenter(page)).toBeGreaterThan(10);
  await press(control(page, RECENTER));
  await expect.poll(() => readOffCenter(page)).toBeLessThan(5);
  await expectDistance(page, distance);
});

test('recentering moves the camera without turning it', async ({ page, press }) => {
  await openFlight(page);
  await choose(page, 'camera', FREE);
  // Another angle than the first one, away from the paraglider.
  await page.evaluate(() => {
    const { camera } = window.testViewer;
    const pitch = camera.pitch - 0.5;
    camera.setView({ orientation: { heading: camera.heading + 1, pitch, roll: 0 } });
  });
  const before = await readCamera(page);
  expect(before.offCenterDeg).toBeGreaterThan(20);
  await press(control(page, RECENTER));
  await expect.poll(() => readOffCenter(page)).toBeLessThan(5);
  const after = await readCamera(page);
  expect(gapBetween(after.headingDeg, before.headingDeg)).toBeLessThan(0.1);
  expect(Math.abs(after.pitchDeg - before.pitchDeg)).toBeLessThan(0.1);
});

test('the angle to the pilot only stays while it is locked', async ({ page, press }) => {
  await openFlight(page);
  await seek(page, 60);
  await waitForRest(() => readDistance(page));
  await press(control(page, LOCK));
  await expect(control(page, UNLOCK)).toHaveCSS('color', 'rgb(250, 204, 21)');
  // For the camera to know the direction of the paraglider before it turns.
  await waitForRest(async () => (await readCamera(page)).sideDeg);
  const { sideDeg } = await readCamera(page);
  const readTurn = async () => gapBetween((await readCamera(page)).sideDeg, sideDeg);
  // The test flight makes a circle in 40 seconds.
  for (const seconds of [70, 80, 95]) {
    await seek(page, seconds);
    await expect.poll(readTurn).toBeLessThan(4);
  }
  await press(control(page, UNLOCK));
  await seek(page, 115);
  await expect.poll(readTurn).toBeGreaterThan(90);
});

test('the pilot view zooms between its limits, from a wide angle', async ({ page }) => {
  await openFlight(page);
  await choose(page, 'camera', PILOT);
  await expect.poll(() => readFieldOfView(page)).toBeCloseTo(115, 1);
  await turnWheel(page, 50);
  await expect.poll(() => readFieldOfView(page)).toBeCloseTo(135, 1);
  await turnWheel(page, -90);
  await expect.poll(() => readFieldOfView(page)).toBeCloseTo(15, 1);
  // The eyes stay on the pilot.
  await expect.poll(() => readDistance(page)).toBeLessThan(1);
});

test('the zoom of each view survives every change of view, until a new flight', async ({ page }) => {
  await openFlight(page);
  const start = await waitForRest(() => readDistance(page));
  await turnWheel(page, -3);
  await expect.poll(() => readDistance(page)).toBeLessThan(start * 0.85);
  const zoomed = await waitForRest(() => readDistance(page));

  await choose(page, 'camera', PILOT);
  await turnWheel(page, -3);
  await expect.poll(() => readFieldOfView(page)).toBeLessThan(100);
  const pilotZoom = await waitForRest(() => readFieldOfView(page));

  for (const mode of [FREE, FOLLOW, FREE, PILOT, FOLLOW]) {
    await choose(page, 'camera', mode);
    if (mode === PILOT) {
      await expect.poll(() => readFieldOfView(page)).toBeCloseTo(pilotZoom, 1);
    } else {
      await expectDistance(page, zoomed);
    }
  }

  await choose(page, 'camera', PILOT);
  await chooseFile(page, DETAILED_FLIGHT);
  await expect(control(page, `Caméra, ${FOLLOW}`)).toBeVisible();
  await expectDistance(page, start);
  await choose(page, 'camera', PILOT);
  await expect.poll(() => readFieldOfView(page)).toBeCloseTo(115, 1);
});

test('the zoom of the free camera stays when the paraglider is followed again', async ({ page }) => {
  await openFlight(page);
  const start = await waitForRest(() => readDistance(page));
  await choose(page, 'camera', FREE);
  await turnWheel(page, -3);
  await expect.poll(() => readDistance(page)).toBeLessThan(start * 0.85);
  const zoomed = await waitForRest(() => readDistance(page));
  await choose(page, 'camera', FOLLOW);
  await expectDistance(page, zoomed);
});
