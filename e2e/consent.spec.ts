import { boxOf, expect, openSite, test, waitForSite } from './support/app';

const SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js';

test.use({ asksConsent: true });

// After `requests`, so that this route comes before the one that refuses unknown hosts.
test.beforeEach(async ({ context, requests: _requests }) => {
  await context.route(SCRIPT, (route) => route.fulfill({ body: '', contentType: 'text/javascript' }));
});

const script = `script[src="${SCRIPT}"]`;

test('nothing is measured before an acceptance, and refusing is kept', async ({ page, press }) => {
  await openSite(page);
  const banner = page.getByRole('region', { name: 'Mesure d’audience' });
  await expect(banner).toBeVisible();
  await expect(page.locator(script)).toHaveCount(0);
  const above = await boxOf(banner);
  const title = await boxOf(page.locator('.welcome-title'));
  expect(above.bottom <= title.y || above.x >= title.right).toBe(true);
  await press(banner.getByRole('button', { name: 'Refuser' }));
  await expect(banner).toHaveCount(0);
  await page.reload();
  await waitForSite(page);
  await expect(banner).toHaveCount(0);
  await expect(page.locator(script)).toHaveCount(0);
});

test('an acceptance loads the script, and the About page withdraws it', async ({ page, press }) => {
  await openSite(page);
  const banner = page.getByRole('region', { name: 'Mesure d’audience' });
  await press(banner.getByRole('button', { name: 'En savoir plus' }));
  const about = page.getByRole('dialog', { name: 'À propos' });
  const choice = about.getByRole('switch', { name: 'Autoriser la mesure d’audience' });
  await expect(choice).toBeInViewport();
  // The banner does not name who measures: the details must, before any choice.
  await expect(about.getByText(/un script de Cloudflare/)).toBeVisible();
  await expect(choice).not.toBeChecked();
  await press(about.getByRole('button', { name: 'Fermer' }));
  await press(banner.getByRole('button', { name: 'Accepter' }));
  await expect(page.locator(script)).toHaveCount(1);
  await press(page.locator('.welcome').getByRole('button', { name: 'À propos' }));
  await expect(choice).toBeChecked();
  await press(choice);
  await expect(about.getByText('La mesure s’arrêtera au prochain chargement de la page.')).toBeVisible();
  await page.reload();
  await waitForSite(page);
  await expect(page.locator(script)).toHaveCount(0);
});
