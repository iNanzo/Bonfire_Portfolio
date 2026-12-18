import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

test('Six Feet Under enters the arena, swaps weapons and resumes by touch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/six-feet-under/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('button', { name: 'Choose your gun' }).tap();
  await page.getByRole('button', { name: 'Enter Last Rest' }).tap();
  await expect(page.locator('#wname')).toHaveText('Revolver');
  await page.locator('#swap').tap();
  await expect(page.locator('#wname')).toHaveText('Cavalry Saber');
  await page.getByRole('button', { name: 'Pause · Esc' }).tap();
  await page.getByRole('button', { name: 'Field guide' }).tap();
  await page.getByRole('button', { name: 'Relics', exact: true }).tap();
  await expect(page.getByText('Coffin Nail', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await page.getByRole('button', { name: 'Resume', exact: true }).tap();
  await expect(page.locator('#wname')).toHaveText('Cavalry Saber');
  expect(errors).toEqual([]);
});
