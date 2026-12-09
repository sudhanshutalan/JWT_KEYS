import { expect, test } from '@playwright/test';

const origin = 'http://127.0.0.1:4329';
const article = 'Example </script><script>fixture()</script>' + 'x'.repeat(70);

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

async function breadcrumbSchemas(page: import('@playwright/test').Page) {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  return scripts.map(value => JSON.parse(value)).filter(schema => schema['@type'] === 'BreadcrumbList');
}

test('published homepage omits breadcrumb navigation and schema', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Breadcrumb', exact: true })).toHaveCount(0);
  expect(await breadcrumbSchemas(page)).toHaveLength(0);
});

for (const [path, labels, paths] of [
  ['/tools/', ['Home', 'Tools'], ['/', '/tools/']],
  ['/jwt-decoder/', ['Home', 'Tools', 'JWT Decoder'], ['/', '/tools/', '/jwt-decoder/']],
  ['/categories/hashing/', ['Home', 'Tools', 'Hashing'], ['/', '/tools/', '/categories/hashing/']],
  ['/blogs/', ['Home', 'Blogs'], ['/', '/blogs/']],
  ['/blogs/example/', ['Home', 'Blogs', article], ['/', '/blogs/', '/blogs/example/']],
  ['/handbook/example/', ['Home', 'Handbook', 'Example chapter'], ['/', '/handbook/', '/handbook/example/']],
  ['/about/', ['Home', 'About'], ['/', '/about/']],
] as const) {
  test('static breadcrumb: ' + path, async ({ page, request }) => {
    await page.goto(origin + path);
    const nav = page.getByRole('navigation', { name: 'Breadcrumb', exact: true });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole('listitem')).toHaveText([...labels]);
    const links = nav.getByRole('link');
    await expect(links).toHaveCount(labels.length - 1);
    for (const [index, href] of paths.slice(0, -1).entries()) {
      await expect(links.nth(index)).toHaveAttribute('href', href);
      expect((await request.get(origin + href)).status()).toBe(200);
    }
    await expect(nav.locator('span[aria-current="page"]')).toHaveText(labels.at(-1)!);
    await expect(nav.locator('svg[aria-hidden="true"]')).toHaveCount(labels.length - 1);
    await expect(page.locator('header ~ main nav[aria-label="Breadcrumb"]').locator('xpath=following::h1')).toHaveCount(1);
    await links.first().focus();
    await page.keyboard.press('Tab');
    await expect(links.first()).not.toBeFocused();
    expect(await nav.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(320);
    const schemas = await breadcrumbSchemas(page);
    if (path === '/about/') {
      expect(schemas).toHaveLength(0);
    } else {
      expect(schemas).toHaveLength(1);
      expect(schemas[0]).toMatchObject({
        '@type': 'BreadcrumbList',
        itemListElement: paths.map((href, i) => ({
          '@type': 'ListItem', position: i + 1, name: labels[i], item: 'https://jwtkeys.com' + href,
        })),
      });
    }
  });
}
