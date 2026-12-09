import { expect, test } from '@playwright/test';

for (const url of [
  'http://127.0.0.1:4328/',
  ...['jwt-decoder', 'blogs/example', 'about', 'workspace'].map(path => 'http://127.0.0.1:4329/' + path + '/'),
]) {
  test('T-SEC-015 / T-OPS-009: no vendor requests or ad placeholders on ' + url, async ({ page }) => {
    const external: string[] = [];
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    if (url.endsWith('/workspace/')) {
      await expect(page.locator('[data-workspace]')).toHaveAttribute('data-clarity-mask', 'true');
      await page.getByRole('textbox').fill('synthetic-denied');
      await page.getByRole('button', { name: 'Process' }).click();
      await expect(page.getByRole('status')).toHaveText('Result ready.');
    }
    await expect(page.locator('[data-ad-placement]')).toHaveCount(0);
    expect(external).toEqual([]);
  });
}
