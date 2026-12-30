import { control, expect, openDemo, openSite, test } from './support/app';

test.use({ showsOnboarding: true });

const introduction = 'Présentation de l’application';

test('the first flight comes with a welcome and the features, step by step, once', async ({ page, press }) => {
  await openSite(page);
  const dialog = page.getByRole('dialog', { name: introduction });
  await expect(dialog).toHaveCount(0);
  await press(page.locator('.welcome-example'));
  await expect(dialog.getByRole('heading', { name: 'Bienvenue dans IGC 3D' })).toBeVisible();
  await press(dialog.getByRole('button', { name: 'Suivant' }));
  await expect(dialog.getByRole('heading', { name: 'Lecture du vol' })).toBeVisible();
  await press(dialog.getByRole('button', { name: 'Précédent' }));
  await expect(dialog.getByRole('img', { name: 'Étape 1 sur 5' })).toBeVisible();
  for (let step = 1; step < 5; step += 1) {
    await press(dialog.getByRole('button', { name: 'Suivant' }));
  }
  await expect(dialog.getByRole('button', { name: 'Passer' })).toBeHidden();
  await press(dialog.getByRole('button', { name: 'Commencer' }));
  await expect(dialog).toHaveCount(0);
  await openDemo(page);
  await expect(dialog).toHaveCount(0);
});

test('the introduction can be skipped', async ({ page, press }) => {
  await openDemo(page);
  const dialog = page.getByRole('dialog', { name: introduction });
  await press(dialog.getByRole('button', { name: 'Passer' }));
  await expect(dialog).toHaveCount(0);
  await openDemo(page);
  await expect(dialog).toHaveCount(0);
});

test('the About page shows the introduction again', async ({ page, press }) => {
  await openDemo(page);
  const dialog = page.getByRole('dialog', { name: introduction });
  await press(dialog.getByRole('button', { name: 'Passer' }));
  await press(control(page, 'À propos'));
  await press(page.getByRole('button', { name: 'Revoir la présentation' }));
  await expect(dialog.getByRole('heading', { name: 'Bienvenue dans IGC 3D' })).toBeVisible();
  await press(dialog.getByRole('button', { name: 'Passer' }));
  await expect(page.getByRole('dialog', { name: 'À propos' })).toBeVisible();
});
