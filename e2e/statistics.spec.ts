import type { Page } from '@playwright/test';
import {
  boxOf,
  control,
  controlBar,
  DETAILED_FLIGHT,
  expect,
  openDemo,
  openFlight,
  test,
} from './support/app';

const YELLOW = 'rgb(250, 204, 21)';
const WHITE = 'rgb(255, 255, 255)';

const panel = (page: Page) => page.locator('.flight-info');
const arrow = (page: Page) => page.getByRole('button', { name: 'Statistiques' });
const details = (page: Page) => page.locator('.stats-group', { hasText: 'Fichier IGC' });

test('the statistics open under the readings, and close to the same height', async ({ page, press }) => {
  await openDemo(page);
  for (const label of ['Altitude', 'Vario', 'Vitesse']) {
    await expect(panel(page).locator('.reading', { hasText: label })).toBeVisible();
  }
  await expect(page.locator('.stats')).toBeHidden();
  await expect(arrow(page)).toHaveAttribute('aria-expanded', 'false');
  const closed = await boxOf(panel(page));

  await press(arrow(page));
  await expect(arrow(page)).toHaveAttribute('aria-expanded', 'true');
  for (const label of ['Hauteur sol', 'Décollage', 'Maximum', 'Atterrissage', 'Moyenne', 'Durée', 'Distance']) {
    await expect(page.locator('.stats-label', { hasText: label }).first()).toBeVisible();
  }
  // A little space between the readings and the details.
  const readings = await boxOf(page.locator('.flight-info-row'));
  const title = await boxOf(page.locator('.stats-title').first());
  expect(title.y - readings.bottom).toBeGreaterThanOrEqual(12);
  expect((await boxOf(panel(page))).bottom).toBeLessThan((await boxOf(controlBar(page))).y);

  await press(arrow(page));
  await expect(page.locator('.stats')).toBeHidden();
  expect((await boxOf(panel(page))).height).toBe(closed.height);
});

test('the readings are centered in their strip', async ({ page }) => {
  await openDemo(page);
  const strip = await boxOf(panel(page));
  const row = await boxOf(page.locator('.flight-info-row'));
  expect(Math.abs(row.centerY - strip.centerY)).toBeLessThanOrEqual(1);
});

test('the statistics show all that the file says, without a taller strip once closed', async ({ page, press }) => {
  await openDemo(page);
  const { height } = await boxOf(panel(page));
  await openFlight(page, DETAILED_FLIGHT);
  expect((await boxOf(panel(page))).height).toBe(height);

  await press(arrow(page));
  const rows = await details(page)
    .locator('.stats-row')
    .evaluateAll((lines) => lines.map((line) => [...line.children].map((child) => child.textContent)));
  expect(rows).toEqual([
    ['Pilote', 'Camille Exemple'],
    ['Passager', 'Dominique Exemple'],
    ['Voile', 'Aile Exemple'],
    ['Immatriculation', 'F-TEST'],
    ['Site', 'Colline Exemple'],
    ['Club', 'Club Exemple'],
    ['Numéro de compétition', '42'],
    ['Catégorie', 'FAI-3'],
    ['Instrument', 'Instrument Exemple'],
    ['Matériel', '7.1'],
    ['Version du logiciel', '0.9'],
    ['GPS', 'Puce Exemple'],
    ['Capteur de pression', 'Capteur Exemple'],
  ]);
  // On a small screen, the end of a long list is reached by scrolling, never under the control bar.
  expect((await boxOf(panel(page))).bottom).toBeLessThan((await boxOf(controlBar(page))).y);
  await details(page).getByText('Capteur Exemple').scrollIntoViewIfNeeded();
  await expect(details(page).getByText('Capteur Exemple')).toBeInViewport();
});

test('a file that says nothing has no such part', async ({ page, press }) => {
  await openFlight(page);
  await press(arrow(page));
  await expect(page.locator('.stats')).toBeVisible();
  await expect(details(page)).toHaveCount(0);
});

test('a button hides the information until the page is loaded again', async ({ page, press }) => {
  await openDemo(page);
  const hide = control(page, 'Masquer les informations du vol');
  // Yellow while it is on.
  await expect(hide).toHaveCSS('color', YELLOW);
  await press(hide);
  await expect(panel(page)).toBeHidden();
  await expect(control(page, 'Afficher les informations du vol')).toHaveCSS('color', WHITE);
  await openDemo(page);
  await expect(panel(page)).toBeVisible();
});
