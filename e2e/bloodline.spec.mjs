import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1194, height: 834 }, hasTouch: true, isMobile: true });

test('Bloodline opens on a landscape tablet and reaches the first fight by touch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/bloodline/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('button', { name: /Begin/ }).tap();
  await page.getByRole('button', { name: /Still Water/ }).tap();
  await page.getByRole('button', { name: /Travel/ }).tap();
  await expect(page.getByRole('button', { name: 'End Turn', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
