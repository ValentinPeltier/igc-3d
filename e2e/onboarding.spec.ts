import { expect, openSite, test } from './support/app';

test.use({ showsOnboarding: true });

const introduction = 'Présentation de l’application';

test('the first visit presents the features step by step, once', async ({ page, press }) => {
  await openSite(page);
  const dialog = page.getByRole('dialog', { name: introduction });
  await expect(dialog.getByRole('heading', { name: 'Rejouez votre vol en 3D' })).toBeVisible();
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
  await openSite(page);
  await expect(dialog).toHaveCount(0);
});

test('the introduction can be skipped', async ({ page, press }) => {
  await openSite(page);
  const dialog = page.getByRole('dialog', { name: introduction });
  await press(dialog.getByRole('button', { name: 'Passer' }));
  await expect(dialog).toHaveCount(0);
  await openSite(page);
  await expect(dialog).toHaveCount(0);
});
