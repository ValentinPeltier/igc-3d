import {
  boxOf,
  chooseFile,
  control,
  controlBar,
  expect,
  openDemo,
  openFlight,
  openSettings,
  openSite,
  PLAIN_FLIGHT,
  test,
} from './support/app';
import { waitForMap } from './support/viewer';

const TIME = '.control-time';

test('the welcome screen offers a file, the demo, the settings and the About page', async ({ page, press }) => {
  await openSite(page);
  await expect(page).toHaveTitle('IGC 3D');
  const file = page.getByRole('button', { name: 'Choisir un fichier' });
  const demo = page.getByRole('button', { name: 'Voir un vol de démo' });
  // The demo is a small link under the button of the file.
  expect((await boxOf(demo)).y).toBeGreaterThanOrEqual((await boxOf(file)).bottom);
  await expect(controlBar(page)).toBeHidden();
  for (const name of ['Paramètres', 'À propos']) {
    await press(page.locator('.welcome').getByRole('button', { name, exact: true }));
    const dialog = page.getByRole('dialog', { name });
    await expect(dialog).toBeVisible();
    await press(dialog.getByRole('button', { name: 'Fermer' }));
    await expect(dialog).toBeHidden();
  }
});

test('the demo flight opens, paused at its start, with its date, its weather and the free map services', async ({
  page,
  requests,
}) => {
  await openDemo(page);
  await expect(page.locator('.welcome')).toHaveCount(0);
  await expect(page.locator('.notification')).toHaveCount(0);
  await expect(control(page, 'Lire')).toBeVisible();
  await expect(page.locator('.control-date')).toHaveText('12 juil. 2026');
  await expect(page.locator('.flight-info')).toContainText(/1\s268/);
  await waitForMap(page);
  // No Cesium ion, and no place names until they are shown.
  // The map can look loaded before its last photos are asked.
  const hosts = () => [...new Set(requests.replaced.map((url) => new URL(url).host))].sort();
  await expect
    .poll(hosts)
    .toEqual(['data.geopf.fr', 'historical-forecast-api.open-meteo.com', 'tiles.mapterhorn.com']);
});

test('a file of the user opens, from the welcome screen then from the control bar', async ({ page, press }) => {
  await openFlight(page);
  await expect(page.locator(TIME)).toHaveText(/^12:0[01]:/);
  const picker = page.waitForEvent('filechooser');
  await press(control(page, 'Charger un fichier'));
  await (await picker).setFiles('public/flights/example.igc');
  await expect(page.locator(TIME)).toHaveText(/^13:4/);
});

test('a dated file of the user gets its weather, from a position rounded to 0.1 degree', async ({
  page,
  requests,
}) => {
  await openFlight(page);
  const weather = () => requests.replaced.filter((url) => url.includes('open-meteo'));
  await expect.poll(() => weather().length).toBe(1);
  const params = new URL(weather()[0]!).searchParams;
  expect(params.get('latitude')).toMatch(/^-?\d+\.\d$/);
  expect(params.get('longitude')).toMatch(/^-?\d+\.\d$/);
  await expect(page.locator('.notification')).toHaveCount(0);
});

test('the clouds are turned off from the control bar, and stay off', async ({ page, press, requests }) => {
  await openDemo(page);
  const weather = () => requests.replaced.filter((url) => url.includes('open-meteo')).length;
  await expect.poll(weather).toBe(1);
  await press(control(page, 'Masquer les nuages'));
  await expect(control(page, 'Afficher les nuages')).toBeVisible();
  await openFlight(page);
  await expect(control(page, 'Afficher les nuages')).toBeVisible();
  expect(weather()).toBe(1);
});

test('a file can be dropped on the page', async ({ page }) => {
  await openSite(page);
  await page.evaluate(async () => {
    const text = await (await fetch('/flights/example.igc')).text();
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([text], 'flight.igc'));
    document.body.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
  });
  await expect(controlBar(page)).toBeVisible();
});

test('a file that is not a flight gives an error, and the user can try again', async ({ page, press }) => {
  await openSite(page);
  await chooseFile(page, 'package.json');
  const error = page.getByRole('alert');
  await expect(error).toContainText('Aucun point GPS trouvé dans ce fichier.');
  await press(error.getByRole('button', { name: 'Fermer' }));
  await expect(error).toHaveCount(0);
  await chooseFile(page, PLAIN_FLIGHT);
  await expect(controlBar(page)).toBeVisible();
});

test('the track starts at the take-off and stops at the landing, unless the settings are off', async ({
  page,
  press,
}) => {
  await openFlight(page);
  const slider = page.locator('.seek-slider');
  const readDuration = async () => Number(await slider.getAttribute('max'));
  // The minutes on the ground are removed at both ends: four minutes of flight stay, out of six.
  expect(Math.abs((await readDuration()) - 240)).toBeLessThan(8);

  const settings = await openSettings(page, 'Trace');
  await press(settings.getByRole('switch', { name: /Arrêter la trace à l’atterrissage/ }));
  await expect.poll(readDuration).toBeGreaterThan(290);
  await press(settings.getByRole('switch', { name: /Commencer la trace au décollage/ }));
  await expect.poll(readDuration).toBe(360);
  await press(settings.getByRole('button', { name: 'Fermer' }));
  await press(control(page, 'Revenir au début'));
  await expect(page.locator(TIME)).toHaveText('12:00:00');
});
