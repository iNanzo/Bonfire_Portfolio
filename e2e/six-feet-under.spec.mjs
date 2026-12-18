import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

test('Combat Lab still reads pre-duel kits and runs the painted court without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      if (name.startsWith('webgl')) return null;
      return original.call(this, name, ...args);
    };
  });
  const kit = [92, 3, 1, [3, 6], { sandbox: true, waves: false }, [], [6]];
  await page.goto('/six-feet-under/lab/#kit=' + btoa(JSON.stringify(kit)));
  await page.locator('[data-a="start"]').tap();
  await expect(page.locator('#weapon')).toContainText('Twin Pistols');
  await expect(page.locator('#bossName')).toContainText(/Saint Winchester/i);
  expect(await page.evaluate(() => window.Scenery.renderer)).toBe('Canvas');
});

test('Combat Lab loads the 3D court and plays the Hangman fight by touch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/six-feet-under/lab/');
  await page.getByRole('button', { name: /Fight the Hangman/i }).tap();
  await expect(page.locator('#boss')).toContainText(/Hangman/i);
  await expect(page.locator('#weapon')).toContainText('Revolver');
  await expect(page.locator('#court')).toBeVisible();
  expect(await page.evaluate(() => window.Scenery.renderer)).toBe('WebGL2');
  const aim = await page.locator('#aim').boundingBox();
  await page.touchscreen.tap(aim.x + aim.width / 2, aim.y + aim.height / 2);
  await expect(page.locator('#ammo')).toHaveText('5 / 6');
  await page.locator('#dash').tap();
  await page.locator('#swap').tap();
  await expect(page.locator('#weapon')).toContainText(/Saber/);
  await page.locator('#skill').tap();
  await expect(page.locator('#skill')).toHaveClass(/cool/);
  await page.getByRole('button', { name: 'Lab', exact: true }).tap();
  await page.locator('[data-a="tab:Share"]').tap();
  const kit = new URL(await page.locator('#link').inputValue()).hash.slice(5);
  expect(JSON.parse(atob(kit))[7]).toBe(true);
  await page.getByRole('button', { name: 'Replay', exact: true }).tap();
  await expect(page.locator('#boss')).toContainText(/Hangman/i);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Lab', exact: true }).tap();
  await page.getByRole('button', { name: 'Resume', exact: true }).tap();
  await expect(page.locator('#move')).toBeVisible();
  expect(errors).toEqual([]);
});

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
