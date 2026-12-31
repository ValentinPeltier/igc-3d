import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { type OutsideRequests, replaceServices } from './services';
import { keepViewer } from './viewer';

export { expect };

/** Invented flight over flat ground: one minute of wait, four minutes of circles, one minute of wait. */
export const PLAIN_FLIGHT = 'e2e/fixtures/plain-flight.igc';
/** The same, whose file tells everything about the pilot, the wing and the instrument. */
export const DETAILED_FLIGHT = 'e2e/fixtures/detailed-flight.igc';

interface Fixtures {
  /** Presses with a finger on a phone, and with the mouse on a computer. */
  press: (target: Locator) => Promise<void>;
  requests: OutsideRequests;
  /** True to arrive as for the first time: the introduction then opens with the first flight. */
  showsOnboarding: boolean;
  /** True to arrive without an answer about the audience measurement, which the site then asks. */
  asksConsent: boolean;
}

/** A page without any outside service. The test fails if the site calls an unknown one, or throws an error. */
export const test = base.extend<Fixtures>({
  showsOnboarding: [false, { option: true }],
  asksConsent: [false, { option: true }],
  requests: async ({ context, baseURL }, use) => {
    const requests = await replaceServices(context, baseURL!);
    await use(requests);
    expect(requests.unexpected).toEqual([]);
  },
  // `requests` first: nothing may load before the services are replaced.
  page: async ({ page, showsOnboarding, asksConsent, requests: _requests }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(keepViewer);
    if (!showsOnboarding) {
      await page.addInitScript(() => localStorage.setItem('onboarding', 'done'));
    }
    if (!asksConsent) {
      // Refused, unless the test already chose: the banner would cover a part of the welcome screen.
      await page.addInitScript(() => {
        if (!localStorage.getItem('audienceConsent')) {
          localStorage.setItem('audienceConsent', JSON.stringify({ isAccepted: false, chosenMs: Date.now() }));
        }
      });
    }
    await use(page);
    expect(errors).toEqual([]);
  },
  press: async ({ hasTouch }, use) => {
    await use((target) => (hasTouch ? target.tap() : target.click()));
  },
});

/** Opens the site, and waits for the loader to leave. */
export async function openSite(page: Page): Promise<void> {
  await page.goto('/');
  await waitForSite(page);
}

/** Waits until the welcome screen is ready, after a load of the page. */
export async function waitForSite(page: Page): Promise<void> {
  await expect(page.locator('.welcome-example')).toBeVisible();
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 30_000 });
}

/** Opens the site, then the invented flight that it offers. */
export async function openDemo(page: Page): Promise<void> {
  await openSite(page);
  await page.locator('.welcome-example').click();
  await expect(controlBar(page)).toBeVisible();
}

/** Opens the site, then a file. */
export async function openFlight(page: Page, path = PLAIN_FLIGHT): Promise<void> {
  await openSite(page);
  await chooseFile(page, path);
  await expect(controlBar(page)).toBeVisible();
}

/** Gives a file to the site, as the file picker of the browser does. */
export async function chooseFile(page: Page, path: string): Promise<void> {
  await page.locator('input[type=file][accept*=igc]').setInputFiles(path);
}

export const controlBar = (page: Page) => page.locator('.control-bar');

/** A button of the control bar, by its name in French. */
export const control = (page: Page, name: string | RegExp) =>
  controlBar(page).getByRole('button', { name, exact: true });

/** The buttons that open the lists, with a part of their name. */
export const LISTS = { speed: /^Vitesse de lecture/, camera: /^Caméra, /, track: /^Trace, / } as const;

/** The buttons of the flight when it opens, in their order: the same on every screen. */
export const FLIGHT_BUTTONS = [
  'Revenir au début',
  'Lire',
  'Vitesse de lecture, 30×',
  'Caméra, Suivre le parapente',
  'Garder le même angle par rapport au pilote',
  'Trace, Trace parcourue',
  'Afficher les noms des lieux',
];
/** The buttons that follow them. */
export const PAGE_BUTTONS = [
  'Masquer les informations du vol',
  'Masquer les nuages',
  'Plein écran',
  'Enregistrer une vidéo',
  // The demo flight, which the tests of the bar open, cannot be shared.
  'Le vol de démo ne peut pas être partagé',
  'Charger un fichier',
  'Paramètres',
  'À propos',
];

/** Chooses an option in one of the lists of the control bar. */
export async function choose(page: Page, list: keyof typeof LISTS, option: string): Promise<void> {
  await control(page, LISTS[list]).click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect(control(page, LISTS[list])).toHaveAccessibleName(new RegExp(`, ${option}$`));
}

/** Moves the flight to a time, in seconds from its start. */
export async function seek(page: Page, seconds: number): Promise<void> {
  await page.locator('.seek-slider').fill(String(seconds));
}

/** Opens the settings from the control bar, on one of their tabs. */
export async function openSettings(page: Page, tab?: string): Promise<Locator> {
  await control(page, 'Paramètres').click();
  const settings = page.getByRole('dialog', { name: 'Paramètres' });
  await expect(settings).toBeVisible();
  if (tab) {
    await settings.getByRole('tab', { name: tab, exact: true }).click();
  }
  return settings;
}

/** Turns the wheel over the map by a number of notches, all at once: over 0 to move away. */
export async function turnWheel(page: Page, notches: number): Promise<void> {
  await page
    .locator('#map canvas')
    .first()
    .evaluate((canvas, count) => {
      const options = { bubbles: true, cancelable: true, clientX: 200, clientY: 300 };
      for (let notch = 0; notch < Math.abs(count); notch += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { ...options, deltaY: Math.sign(count) * 100 }));
      }
    }, notches);
}

/** The place of an element on the screen. */
export async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) {
    throw new Error('Not on the screen');
  }
  const { x, y, width, height } = box;
  return { ...box, right: x + width, bottom: y + height, centerX: x + width / 2, centerY: y + height / 2 };
}

/**
 * Does a double press again until it works. Without a graphics card, a slow picture may put more time between the
 * two presses than the site allows.
 */
export async function repeatUntil(press: () => Promise<void>, isDone: () => Promise<boolean>): Promise<void> {
  await expect(async () => {
    await press();
    await expect.poll(isDone, { timeout: 5000 }).toBe(true);
  }).toPass({ timeout: 45_000 });
}

/**
 * Waits until a measure stops changing, such as a zoom that slows down, and returns it. Without a graphics card,
 * two readings in a row may come from the same picture: only several of them tell that nothing moves.
 */
export async function waitForRest(measure: () => Promise<number>): Promise<number> {
  let last = Number.NaN;
  let stillReadings = 0;
  await expect
    .poll(
      async () => {
        const previous = last;
        last = await measure();
        stillReadings = Math.abs(last - previous) < 0.001 ? stillReadings + 1 : 0;
        return stillReadings;
      },
      { intervals: [200], timeout: 40_000 },
    )
    .toBeGreaterThanOrEqual(5);
  return last;
}

/** Expects an element to be entirely on the screen. */
export async function expectOnScreen(page: Page, target: Locator): Promise<void> {
  const box = await boxOf(target);
  const { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(width);
  expect(box.bottom).toBeLessThanOrEqual(height);
}

/** Expects each value to be clearly under the previous one, or clearly over it. */
export function expectOrder(values: readonly number[], order: 'falling' | 'rising'): void {
  values.slice(1).forEach((value, index) => {
    const ratio = value / values[index]!;
    expect(order === 'falling' ? 1 / ratio : ratio, values.join(', ')).toBeGreaterThan(1.05);
  });
}
