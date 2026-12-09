import { expect, test } from '@playwright/test';
import { catalog } from '../../src/lib/catalog/build';

test('T-FR-GEN-001 / T-FR-PAGE-007: shared landmarks, skip target and published links', async ({ page }) => {
  await page.goto('/');
  for (const role of ['banner', 'main', 'contentinfo'] as const) {
    await expect(page.getByRole(role)).toHaveCount(1);
  }
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to main content')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('link', { name: 'JWTKeys home' }).click();
  await expect(page).toHaveURL(/\/$/);
  for (const name of ['Primary', 'Footer']) {
    const nav = page.getByRole('navigation', { name, exact: true });
    await expect(nav.locator('a[aria-current=page]')).toHaveText('Home');
    const paths = await nav.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(new Set(paths)).toEqual(catalog.getPublishedRoutes());
  }
});

test('D-001: mobile disclosure, Escape, outside click and breakpoint reset', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu' });
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await menu.focus();
  await menu.press('Enter');
  await expect(nav).toBeVisible();
  await page.keyboard.press('Tab');
  const jwtGroup = nav.locator('summary', { hasText: 'JWT Tools' });
  await expect(jwtGroup).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'JWT Decoder', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(jwtGroup).toBeFocused();
  await expect(nav.getByRole('link', { name: 'JWT Decoder', exact: true })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(nav).toBeHidden();
  await menu.click();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(nav).toBeHidden();
  await menu.click();
  await page.setViewportSize({ width: 1024, height: 700 });
  await expect(menu).toBeHidden();
  await expect(nav).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(nav).toBeHidden();
});

test.describe('static mobile navigation', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
  test('published links remain reachable without scripts', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Home' })).toBeVisible();
  });
});
