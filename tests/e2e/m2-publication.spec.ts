import { expect, test } from '@playwright/test';
import { catalog } from '../../src/lib/catalog/build';
import { getCanonicalUrl } from '../../src/data/routes';

test.describe('DEV-206 static publication', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
  test('T-FR-PAGE-003,016–023 / T-SEO-001–007: guides, routes, metadata and breadcrumb parity', async ({ page, request }) => {
    const manifest = catalog.getPublishedRoutes();
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    expect(catalog.getPublishedTools()).toHaveLength(4);
    for (const tool of catalog.getPublishedTools().filter(tool => tool.slug)) {
      const response = await page.goto(tool.route);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(tool.title);
      await expect(page.locator('h1')).toHaveCount(1);
      titles.add(await page.title());
      descriptions.add((await page.locator('meta[name=description]').getAttribute('content'))!);
      const canonical = getCanonicalUrl(tool.route, manifest);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
      await expect(page.getByRole('heading', { name: /How to/ })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Common questions' })).toBeVisible();
      await expect(page.locator('[data-js-notice]')).toBeVisible();
      await expect(page.locator('[data-js-notice]')).toContainText('JavaScript');
      await expect(page.locator('[data-process]')).toBeDisabled();
      const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
      await expect(breadcrumb).toHaveCount(1);
      await expect(breadcrumb.locator('[aria-current=page]')).toHaveText(tool.title);
      await expect(breadcrumb.locator('[aria-current=page] a')).toHaveCount(0);
      expect(await breadcrumb.locator('a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))).toEqual(['/', '/tools/']);
      const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
      const parsed = schemas.map(value => JSON.parse(value));
      expect(parsed.filter(schema => schema['@type'] === 'BreadcrumbList')).toEqual([expect.objectContaining({
        itemListElement: ['Home', 'Tools', tool.title].map((name, index) => ({
          '@type': 'ListItem', position: index + 1, name,
          item: getCanonicalUrl(['/', '/tools/', tool.route][index], manifest),
        })),
      })]);
      expect(parsed.filter(schema => schema['@type'] === 'WebApplication')).toEqual([expect.objectContaining({ name: tool.title, url: canonical })]);
      const related = page.getByRole('region', { name: 'Related tools' });
      expect(await related.locator('a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))).toEqual(catalog.getRelatedTools(tool.id).map(item => item.route));
      for (const href of await page.locator('a[href^="/"]').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')!))) {
        expect(manifest.has(href), href).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
    expect(titles.size).toBe(3);
    expect(descriptions.size).toBe(3);
    for (const path of ['/tools/jwt-decoder/', '/blog/', '/jwt-generator/', '/jwt-validator/', '/jwt-secret-key-generator/']) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
});
