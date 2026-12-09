import { test, expect } from '@playwright/test';

test.use({ launchOptions: { ignoreDefaultArgs: ['--disable-back-forward-cache'] } });

test('DEV-102: generate, mask, reveal, copy, regenerate and clear on the homepage', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    let calls = 0;
    Object.defineProperty(crypto, 'getRandomValues', { value: (bytes: Uint8Array) => bytes.fill(++calls) });
  });
  await page.goto('/');
  const generate = page.getByRole('button', { name: 'Generate secret' });
  const output = page.locator('[data-result] pre');
  await expect(page.getByRole('heading', { name: 'JWT Secret Key Generator' })).toBeVisible();
  await generate.click();
  await expect(page.getByText('HS256 · 32 bytes · 256 bits · 43 encoded characters')).toBeVisible();
  const first = Buffer.alloc(32, 1).toString('base64url');
  expect(await page.content()).not.toContain(first);
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(first);
  await generate.click();
  await page.getByRole('button', { name: 'Reveal' }).click();
  await expect(output).toHaveText(Buffer.alloc(32, 2).toString('base64url'));
  for (const [algorithm, min] of [['HS384', 48], ['HS512', 64], ['HS256', 32]] as const) {
    await page.getByLabel('Algorithm', { exact: true }).selectOption(algorithm);
    const length = page.getByLabel('Key length (bytes)');
    await expect(length).toHaveValue(String(min));
    await expect(output).toBeHidden();
    await length.fill(String(min - 1));
    await generate.click();
    await expect(page.getByRole('status')).toContainText('Enter a whole number');
    await length.fill(String(min));
    await generate.click();
    await expect(output).toHaveText('Result hidden');
  }
  for (const [format, chars] of [['Hex', 2048], ['Base64', 1368], ['Base64URL', 1366]] as const) {
    await page.getByLabel('Output encoding').selectOption(format);
    await page.getByLabel('Key length (bytes)').fill('1024');
    await generate.click();
    await expect(page.locator('[data-counts]')).toContainText(chars + ' encoded characters');
  }
  await page.getByRole('button', {name: 'Clear', exact: true}).click();
  await expect(output).toBeEmpty();
  await expect(page.getByLabel('Key length (bytes)')).toHaveValue('32');
});

test('T-FR-PAGE-001/002: homepage puts the generator before guidance and resolves workflow links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('JWT Secret Key Generator');
  expect(await page.locator('#secret-generator').evaluate(tool => Boolean(tool.compareDocumentPosition(document.querySelector('#use-key')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  const workflow = page.getByRole('navigation', { name: 'Signing key workflow' });
  for (const link of await workflow.locator('a[href^="#"]').all()) {
    await link.click();
    await expect(page.locator(':target h2')).toBeVisible();
  }
  await expect(page.locator('#decode-key pre code')).toHaveCount(3);
  await expect(page.getByText('Does signing hide the payload?')).toBeVisible();
});

test('T-FR-SECRET-001: missing RNG disables the homepage generator', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'getRandomValues', { value: undefined }));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Generate secret' })).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('secure connection');
});

test('T-SEC-003/012/016: denied copy and failed regeneration do not leak the homepage secret', async ({ page, context }) => {
  const bytes = Buffer.from('DEV104-synthetic-key-material-00');
  expect(bytes.length).toBe(32);
  const observed: string[] = [];
  let downloads = 0;
  page.on('request', r => observed.push(r.url(), r.postData() ?? '', JSON.stringify(r.headers())));
  page.on('console', m => observed.push(m.text()));
  page.on('pageerror', e => observed.push(e.message));
  page.on('download', () => downloads++);
  await page.addInitScript(sample => {
    let generated = false;
    Object.defineProperty(crypto, 'getRandomValues', { value: (target: Uint8Array) => {
      if (generated) throw new Error(String.fromCharCode(...sample));
      generated = true;
      target.set(sample);
      return target;
    } });
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
    } });
  }, [...bytes]);
  await page.goto('/');
  const generate = page.getByRole('button', { name: 'Generate secret' });
  await generate.press('Enter');
  await page.getByRole('button', { name: 'Copy', exact: true }).press('Enter');
  await expect(page.getByRole('status')).toContainText('copy manually');
  await page.getByRole('button', { name: 'Reveal' }).press('Enter');
  await expect(page.locator('[data-result] pre')).toHaveText(bytes.toString('base64url'));
  await generate.press('Enter');
  await expect(page.getByRole('status')).toContainText('Could not finish');
  await expect(page.locator('[data-result] pre')).toBeEmpty();
  observed.push(await page.content(), JSON.stringify(await context.cookies()), await page.evaluate(async () => {
    return JSON.stringify([location.href, history.state, localStorage, sessionStorage,
      await indexedDB.databases(), await caches.keys()]);
  }));
  expect(downloads).toBe(0);
  for (const encoding of ['utf8', 'base64', 'base64url', 'hex'] as const) {
    expect(observed.join('\n')).not.toContain(bytes.toString(encoding));
  }
});

test('T-SEC-014: actual BFCache restore clears revealed output', async ({ page }) => {
  await page.addInitScript(() => window.addEventListener('pageshow', event => {
    document.documentElement.dataset.persisted = String(event.persisted);
  }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Generate secret' }).click();
  await page.getByRole('button', { name: 'Reveal' }).click();
  await expect(page.locator('[data-result] pre')).toHaveText(/^[A-Za-z0-9_-]{43}$/);
  await page.goto('/favicon.svg');
  await page.goBack({ waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveAttribute('data-persisted', 'true');
  await expect(page.locator('[data-result] pre')).toBeEmpty();
  await expect(page.locator('[data-workspace]')).toHaveAttribute('data-phase', 'idle');
});
