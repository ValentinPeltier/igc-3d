import { control, expect, openFlight, openSettings, test } from './support/app';
import { FLYING_SITE } from './support/services';
import { readPlaceNames } from './support/viewer';

test('the names of the places show on request, for the kinds chosen in the settings', async ({
  page,
  press,
  requests,
}) => {
  await openFlight(page);
  const show = control(page, 'Afficher les noms des lieux');
  await expect(show).toHaveCSS('color', 'rgb(255, 255, 255)');
  expect(requests.replaced.filter((url) => url.includes('data.gouv.fr'))).toEqual([]);
  await press(show);
  await expect(control(page, 'Masquer les noms des lieux')).toHaveCSS('color', 'rgb(250, 204, 21)');
  const hasSite = async () => (await readPlaceNames(page)).some((name) => name.includes(FLYING_SITE));
  await expect.poll(hasSite).toBe(true);
  await expect(page.locator('.cesium-viewer-bottom')).toContainText('© FFVL');
  await expect(page.locator('.cesium-viewer-bottom')).toContainText('© OpenStreetMap');

  const settings = await openSettings(page, 'Lieux');
  await expect(settings.getByRole('tabpanel').getByRole('switch')).toHaveCount(6);
  await press(settings.getByRole('switch', { name: 'Décollages (France)' }));
  await press(settings.getByRole('button', { name: 'Fermer' }));
  await expect.poll(hasSite).toBe(false);
});
