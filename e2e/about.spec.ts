import { control, expect, openDemo, test } from './support/app';

test('the About page gives the licence, the project and the credits', async ({ page, press, hasTouch }) => {
  await openDemo(page);
  await press(control(page, 'À propos'));
  const about = page.getByRole('dialog', { name: 'À propos' });
  await expect(about.getByRole('heading', { name: 'La carte selon le pays' })).toBeVisible();
  await expect(about.locator('strong')).toContainText('Votre fichier reste sur votre appareil, sauf si vous créez un lien pour le partager.');
  const contact = about.locator('section', { has: page.getByRole('heading', { name: 'Me contacter' }) });
  await expect(contact.getByRole('link', { name: 'igc-3d@proton.me' })).toHaveAttribute(
    'href',
    'mailto:igc-3d@proton.me',
  );
  const donation = about.getByRole('link', { name: 'Offrir un café' });
  await expect(donation).toHaveAttribute('href', 'https://buymeacoffee.com/valentinpeltier');
  await expect(donation).toHaveAttribute('target', '_blank');
  await expect(donation).toHaveAttribute('rel', 'noopener');
  const notice = about.locator('section', { has: page.getByRole('heading', { name: 'Données personnelles' }) });
  await expect(notice.getByRole('link', { name: 'igc-3d@proton.me' })).toHaveAttribute(
    'href',
    'mailto:igc-3d@proton.me',
  );
  await expect(notice.getByRole('link', { name: 'Déposer une plainte à la CNIL' })).toBeVisible();
  await press(about.getByRole('tab', { name: 'Crédits' }));
  const project = about.getByRole('link', { name: 'Voir le projet sur GitHub' });
  await expect(project).toHaveAttribute('href', 'https://github.com/ValentinPeltier/igc-3d');
  await expect(project).toHaveAttribute('target', '_blank');
  const brands = about.locator('section', { has: page.getByRole('heading', { name: 'Marques' }) });
  await expect(brands).toContainText('n’est affiliée à aucune marque');
  const contribution = about.locator('section', { has: page.getByRole('heading', { name: 'Participer' }) });
  await expect(contribution).toContainText('issue');
  await expect(contribution).toContainText('pull request');
  await expect(contribution).toContainText('Le code est libre. Licence : MIT');
  await expect(contribution.getByRole('link', { name: 'MIT', exact: true })).toHaveAttribute(
    'href',
    'https://opensource.org/license/mit',
  );
  for (const source of ['Mapterhorn', 'IGN, BD ORTHO', '© OpenStreetMap', 'FFVL, terrains de pratique', 'CesiumJS']) {
    await expect(about.getByRole('link', { name: source, exact: true })).toBeVisible();
  }
  await expect(about.getByRole('link', { name: 'Weather data by Open-Meteo.com' })).toBeVisible();
  await expect(about.getByRole('link', { name: 'Valentin Peltier' })).toHaveAttribute(
    'href',
    'https://github.com/ValentinPeltier',
  );
  await press(about.getByRole('tab', { name: 'Contrôles' }));
  // The view is chosen in a list, which starts on the first one.
  const view = about.getByRole('button', { name: /^Caméra,/ });
  await expect(view).toHaveText('Suivre le parapente');
  await press(view);
  await press(about.getByRole('option', { name: 'Caméra libre' }));
  await expect(view).toHaveText('Caméra libre');
  // The device in use is chosen first.
  await expect(about.getByRole('radio', { name: 'Mobile' })).toBeChecked({ checked: hasTouch });
  await press(about.getByText('Ordinateur', { exact: true }));
  await expect(about).toContainText('Ctrl, Cmd ou Maj');
  await press(about.getByText('Mobile', { exact: true }));
  await expect(about).toContainText('le sol suit votre doigt');
  await expect(about).not.toContainText('Ctrl, Cmd ou Maj');
  await press(about.getByRole('tab', { name: 'Version' }));
  await expect(about.getByRole('heading', { name: /30.*2026/ })).toBeVisible();
});
