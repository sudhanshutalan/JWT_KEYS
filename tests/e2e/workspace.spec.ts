import { expect, test } from '@playwright/test';

const url = 'http://127.0.0.1:4329/workspace/';
test('DEV-011: validation, stale work, failure, masking and explicit copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(url);
  const input = page.getByRole('textbox');
  const process = page.getByRole('button', { name: 'Process' });
  const phase = page.locator('[data-workspace]');
  await expect(phase).toHaveAttribute('data-phase', 'idle');
  await process.press('Enter');
  await expect(phase).toHaveAttribute('data-phase', 'invalid');
  await input.fill('old');
  await process.click();
  await expect(phase).toHaveAttribute('data-phase', 'processing');
  await input.fill('failure');
  await process.click();
  await expect(phase).toHaveAttribute('data-phase', 'failure');
  const sample = '<b>synthetic</b>';
  await input.fill(sample);
  await process.click();
  await expect(phase).toHaveAttribute('data-phase', 'success');
  await expect(phase).not.toContainText(sample);
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('status')).toHaveText('Copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(sample);
  await page.getByRole('button', { name: 'Reveal' }).press('Enter');
  await expect(page.locator('pre')).toHaveText(sample);
  await expect(page.locator('pre b')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide' }).click();
  await expect(phase).not.toContainText(sample);
  await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('status')).toContainText('copy manually');
  await process.click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.waitForTimeout(300);
  await expect(phase).toHaveAttribute('data-phase', 'idle');
  await expect(input).toHaveValue('');
  await input.fill(sample);
  await page.goto(url + '?next');
  await page.goBack();
  await expect(input).toHaveValue('');
});
test('DEV-011: missing capability blocks processing', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'subtle', { value: undefined }));
  await page.goto(url);
  await expect(page.getByRole('status')).toContainText('supported browser');
  await expect(page.getByRole('button', { name: 'Process' })).toBeDisabled();
});
test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('DEV-011: readable notice and inactive controls', async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('body')).toContainText('Enable JavaScript');
    await expect(page.getByRole('button', { name: 'Process' })).toBeDisabled();
  });
});

test('DEV-011: processing does not send, store, log or automatically export the canary', async ({ page, context }) => {
  const sample = 'synthetic-canary-011';
  const observed: string[] = [];
  await page.goto(url);
  page.on('request', request => observed.push(request.url(), request.postData() ?? '', JSON.stringify(request.headers())));
  page.on('console', message => observed.push(message.text()));
  page.on('pageerror', error => observed.push(error.message));
  let downloaded = false;
  page.on('download', () => { downloaded = true; });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('unchanged'));
  await page.getByRole('textbox').fill(sample);
  await page.getByRole('button', { name: 'Process' }).click();
  await expect(page.getByRole('status')).toHaveText('Result ready.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('unchanged');
  observed.push(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, history.state, location.href])));
  observed.push(JSON.stringify(await context.cookies()));
  expect(observed.join(' ')).not.toContain(sample);
  expect(downloaded).toBe(false);
});
