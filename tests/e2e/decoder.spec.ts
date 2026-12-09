import { expect, test } from '@playwright/test';
test('T-FR-DEC-001–004: unverified sections, safe rendering, copy and invalidation', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const faviconLoaded = page.waitForResponse(response => response.url() === 'http://127.0.0.1:4328/favicon.svg');
  await page.goto('/jwt-decoder/');
  await faviconLoaded;
  await page.evaluate(async () => { await document.fonts.load('16px "Geist Mono"'); });
  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', jku: 'https://invalid.example/keys' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ exp: 0, text: '<img src=x onerror=alert(1)>' })).toString('base64url');
  await page.getByLabel('Compact JWT').fill(`${header}.${payload}.AA`);
  await page.getByRole('button', { name: 'Decode', exact: true }).click();
  await expect(page.locator('[data-section=Dates]')).toContainText('1970-01-01');
  await expect(page.locator('[data-section=Payload]')).toContainText('<img');
  await expect(page.locator('img')).toHaveCount(0);
  await page.getByRole('button', { name: 'Copy payload', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('"exp": 0');
  expect(requests).toEqual([]);
  await page.getByLabel('Compact JWT').fill('bad');
  await expect(page.locator('[data-result]')).toBeHidden();
  await expect(page.locator('[data-section=Payload]')).toBeEmpty();
  await expect(page.locator('jwt-decoder strong')).toHaveText('UNVERIFIED');
  await page.getByRole('button', { name: 'Decode', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('three nonempty');
});

test('T-FR-GEN-006–014: keyboard, mobile, failed copy, cleanup and no persistence', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/jwt-decoder/');
  await page.evaluate(() => { Object.defineProperty(navigator.clipboard, 'writeText', { value: async () => { throw new Error('Denied'); } }); });
  const token = `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from('{"canary":"DECODER_CANARY","exp":"bad","iat":-0.5,"nbf":1e20}').toString('base64url')}.AA`;
  await page.getByLabel('Compact JWT').fill(token);
  await page.getByRole('button', { name: 'Decode', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-section=Dates]')).toContainText('Invalid NumericDate');
  await expect(page.locator('[data-section=Dates]')).toContainText('1969-12-31T23:59:59.500Z');
  await expect(page.locator('[data-section=Dates]')).toContainText('Unrepresentable NumericDate');
  for (const name of ['header', 'payload', 'signature']) {
    await page.getByRole('button', { name: `Copy ${name}`, exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Copy failed');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie, location.href]))).not.toContain('DECODER_CANARY');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await expect(page.getByLabel('Compact JWT')).toHaveValue('');
  await expect(page.locator('[data-section=Payload]')).toBeEmpty();
  await page.evaluate(() => { const element = document.querySelector('jwt-decoder')!; element.remove(); document.querySelector('main')!.append(element); });
  await page.getByLabel('Compact JWT').fill(token);
  await page.getByRole('button', { name: 'Decode', exact: true }).click();
  await expect(page.locator('[data-section=Payload]')).toContainText('DECODER_CANARY');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.locator('[data-result]')).toBeHidden();
});
