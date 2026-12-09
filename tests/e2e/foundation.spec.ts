import { test, expect } from '@playwright/test';

test('NFR-005: the built homepage reflows without horizontal scrolling', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('NFR-004: system palettes, local fonts and keyboard focus', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready.then(() => true));
  for (const family of ['Geist', 'Geist Mono']) {
    expect(await page.evaluate(name => [...document.fonts].some(font =>
      font.family.replaceAll('"', '') === name && font.status === 'loaded'), family)).toBeTruthy();
  }
  await page.getByLabel('Theme').selectOption('system');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(10, 16, 29)');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveCSS('outline-width', '2px');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});
