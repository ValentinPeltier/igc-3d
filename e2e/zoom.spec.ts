import type { Page } from '@playwright/test';
import { choose, expect, expectOrder, openFlight, openSite, test, turnWheel, waitForRest } from './support/app';
import { type CameraState, distanceBetween, readCamera, waitForMap } from './support/viewer';

const FREE = 'Caméra libre';
const PILOT = 'Vue du pilote';

/** Waits for the end of a zoom, which is smoothed. */
async function readStill(page: Page): Promise<CameraState> {
  await waitForRest(async () => {
    const { x, y, z, fieldOfViewDeg } = await readCamera(page);
    return x + y + z + fieldOfViewDeg;
  });
  return readCamera(page);
}

/** The camera at the start, then after each notch. */
async function turnSlowly(page: Page, notches: number): Promise<CameraState[]> {
  const cameras = [await readStill(page)];
  for (let notch = 0; notch < Math.abs(notches); notch += 1) {
    await turnWheel(page, Math.sign(notches));
    cameras.push(await readStill(page));
  }
  return cameras;
}

/** What changes between each camera and the next. */
const compareNeighbours = (cameras: readonly CameraState[], compare: (a: CameraState, b: CameraState) => number) =>
  cameras.slice(1).map((camera, index) => compare(cameras[index]!, camera));

/** How much larger the picture is than with an angle of 90°. */
const readEnlargement = ({ fieldOfViewDeg }: CameraState) => 1 / Math.tan((fieldOfViewDeg * Math.PI) / 360);

async function openView(page: Page, mode: string | null): Promise<void> {
  await openFlight(page);
  if (mode) {
    await choose(page, 'camera', mode);
  }
  await waitForMap(page);
}

for (const [view, mode] of [
  ['follow view', null],
  ['free camera', FREE],
] as const) {
  test(`quick notches zoom as much as slow ones: ${view}`, async ({ page }) => {
    await openView(page, mode);
    const slow = await turnSlowly(page, -5);
    await openView(page, mode);
    const start = await readStill(page);
    await turnWheel(page, -5);
    const quickM = distanceBetween(start, await readStill(page));
    const slowM = distanceBetween(slow[0]!, slow.at(-1)!);
    expect(slowM).toBeGreaterThan(50);
    expect(Math.abs(quickM / slowM - 1)).toBeLessThan(0.03);
  });

  test(`each notch covers fewer metres on the way in, and more on the way out: ${view}`, async ({ page }) => {
    await openView(page, mode);
    expectOrder(compareNeighbours(await turnSlowly(page, -5), distanceBetween), 'falling');
    expectOrder(compareNeighbours(await turnSlowly(page, 5), distanceBetween), 'rising');
  });
}

test('each notch enlarges the pilot view by the same ratio, quick or slow', async ({ page }) => {
  await openView(page, PILOT);
  const cameras = await turnSlowly(page, -5);
  const ratios = compareNeighbours(cameras, (a, b) => readEnlargement(b) / readEnlargement(a));
  expect(ratios[0]!).toBeGreaterThan(1.1);
  for (const ratio of ratios) {
    expect(ratio).toBeCloseTo(ratios[0]!, 2);
  }
  await turnWheel(page, 5);
  expect((await readStill(page)).fieldOfViewDeg).toBeCloseTo(cameras[0]!.fieldOfViewDeg, 1);
});

test('the welcome screen stays still, whatever the wheel and the mouse do', async ({ page }) => {
  await openSite(page);
  const readView = () =>
    page.evaluate(() => {
      const { positionWC, heading, pitch } = window.testViewer.camera;
      return [positionWC.x, positionWC.y, heading, pitch];
    });
  await waitForMap(page);
  const start = await readView();
  await turnWheel(page, -3);
  await page.mouse.move(200, 100);
  await page.mouse.down();
  await page.mouse.move(300, 160, { steps: 5 });
  await page.mouse.up();
  // There is no event to wait for when nothing must happen.
  await page.waitForTimeout(700);
  expect(await readView()).toEqual(start);
});
