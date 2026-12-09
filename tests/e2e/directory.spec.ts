import { expect, test } from '@playwright/test';
import { catalog } from '../../src/lib/catalog/build';

test('T-FR-PAGE-004: search, membership filter and keyboard reset stay local', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/tools/');
  const search = page.getByLabel('Search tools');
  const category = page.getByLabel('Category', { exact: true });
  const status = page.locator('.directory [role=status]');
  await category.selectOption('key-generators');
  for (const query of ['jwt SECRET key generator', 'hS384/HS512', 'GENERATE RANDOM']) {
    await search.fill(query);
    await expect(status).toHaveText('1 tool');
    await expect(page.locator('.directory li:visible a')).toHaveAttribute('href', '/');
  }
  await search.fill('nothing matches');
  await expect(status).toContainText('No matching tools');
  await expect(page.locator('.directory li:visible')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).press('Enter');
  await expect(search).toBeFocused();
  await expect(category).toHaveValue('');
  await expect(search).toHaveValue('');
  await expect(status).toHaveText('4 tools');
  await expect(page).toHaveURL(/\/tools\/$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test.describe('static directory', () => {
  test.use({ javaScriptEnabled: false });
  test('T-SEO-005/008: links every published tool and ignores query variants', async ({ page }) => {
    await page.goto('/tools/?search=ignored');
    await expect(page.getByLabel('Search tools')).toBeHidden();
    const paths = await page.locator('.directory li a').evaluateAll(links => links.map(a => a.getAttribute('href')));
    expect(paths.sort()).toEqual(catalog.getPublishedTools().map(tool => tool.route).sort());
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://jwtkeys.com/tools/');
  });
});
