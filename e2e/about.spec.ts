import { control, expect, openDemo, test } from './support/app';

test('the About page gives the licence, the project and the credits', async ({ page, press }) => {
  await openDemo(page);
  await press(control(page, 'À propos'));
  const about = page.getByRole('dialog', { name: 'À propos' });
  const project = about.getByRole('link', { name: 'Voir le projet sur GitHub' });
  await expect(project).toHaveAttribute('href', 'https://github.com/ValentinPeltier/igc-3d');
  await expect(project).toHaveAttribute('target', '_blank');
  const contribution = about.locator('section', { has: page.getByRole('heading', { name: 'Participer' }) });
  await expect(contribution).toContainText('issue');
  await expect(contribution).toContainText('pull request');
  await expect(contribution).toContainText('Le code est libre, y compris pour un usage commercial. Licence : MIT');
  await expect(contribution.getByRole('link', { name: 'MIT', exact: true })).toHaveAttribute(
    'href',
    'https://opensource.org/license/mit',
  );
  for (const source of ['Mapterhorn', 'IGN, BD ORTHO', '© OpenStreetMap', 'FFVL, terrains de pratique', 'CesiumJS']) {
    await expect(about.getByRole('link', { name: source, exact: true })).toBeVisible();
  }
  // Nothing about the weather while the clouds are off.
  await expect(about).not.toContainText('Open-Meteo');
});
