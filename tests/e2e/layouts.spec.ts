import { expect, test } from '@playwright/test';

test.use({ javaScriptEnabled: false });

for (const [path, type, description] of [
  ['/jwt-decoder/', 'WebApplication', 'Read the header and payload of a sample token.'],
  ['/blogs/example/', 'Article', 'An example of token inspection.'],
  ['/about/', null, 'About the test project.'],
] as const) {
  test('DEV-010: static layout and SEO for ' + path, async ({ page }) => {
    await page.goto('http://127.0.0.1:4329' + path + '?example=ignored');
    const url = 'https://jwtkeys.com' + path;
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveCount(1);
    const name = await heading.innerText();
    await expect(page).toHaveTitle(type === 'WebApplication' ? 'Inspect a JWT' : name);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    for (const [property, value] of Object.entries({
      title: await page.title(), description, url, type: type === 'Article' ? 'article' : 'website',
    })) {
      await expect(page.locator('meta[property="og:' + property + '"]')).toHaveAttribute('content', value);
    }
    const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents())
      .map(value => JSON.parse(value));
    expect(schemas.map(schema => schema['@type'])).toEqual(type ? [type, 'BreadcrumbList'] : []);
    if (type === 'Article') {
      expect(schemas[0]).toMatchObject({ headline: name, url, description, author: { name: 'Fixture author' },
        datePublished: '2026-12-01', dateModified: '2026-12-02' });
      await expect(page.locator('article time')).toHaveText(['2026-12-01', '2026-12-02']);
      await expect(page.getByRole('article').getByRole('link', { name: 'JWT Decoder' })).toHaveAttribute('href', '/jwt-decoder/');
    } else if (type === 'WebApplication') {
      expect(schemas[0]).toMatchObject({ name, url, description });
      await expect(page.getByRole('region', { name: 'Decoder workspace' })).toBeVisible();
      await expect(page.getByText('Decoding does not verify a signature.')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'How to decode a token' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Browse tools' })).toHaveAttribute('href', '/tools/');
    } else {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await expect(page.getByText('Resource body')).toBeVisible();
    }
  });
}
