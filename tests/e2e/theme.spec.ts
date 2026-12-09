import { expect, test } from '@playwright/test';

test('T-FR-GEN-002 / D-002: keyboard choice persists; only System follows OS changes', async ({ page }) => {
  await page.route('**/', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'Content-Security-Policy': "script-src 'self'" } });
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const control = page.getByRole('combobox', { name: 'Theme' });
  await expect(control).toHaveValue('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link').last().focus();
  await page.keyboard.press('Tab');
  await expect(control).toBeFocused();
  await control.press('d');
  await expect(control).toHaveValue('dark');
  await control.selectOption('light');
  await expect(control).toHaveValue('light');
  await page.reload();
  await expect(control).toHaveValue('light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await control.selectOption('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await control.selectOption('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({ 'jwtkeys.theme': 'system' });
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect(await page.context().cookies()).toEqual([]);
});

test('T-SEC-013: invalid preference falls back; unrelated input is not persisted', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('jwtkeys.theme', 'invalid'));
  await page.goto('/?example=SYNTHETIC_THEME_CANARY');
  const control = page.getByLabel('Theme');
  await expect(control).toHaveValue('light');
  await control.selectOption('dark');
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual({ 'jwtkeys.theme': 'dark' });
});

test('storage failure leaves the control usable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Unavailable', 'SecurityError'); },
  }));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByLabel('Theme').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test.describe('CSS fallback', () => {
  test.use({ javaScriptEnabled: false });
  test('no JS: remain light without offering an inert control', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByRole('combobox', { name: 'Theme' })).toHaveCount(0);
    await expect(page.getByLabel('Algorithm', { exact: true })).toBeDisabled();
    await expect(page.getByText('Enable JavaScript to use this tool.')).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });
});
