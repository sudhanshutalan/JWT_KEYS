import { expect, test } from '@playwright/test';

test('T-FR-B64-001–004: explicit conversion, mode invalidation, errors and empty success', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('http://127.0.0.1:4329/base64/');
  const input = page.getByRole('textbox');
  const output = page.locator('pre');
  await input.fill('f');
  await page.getByRole('button', { name: 'Encode' }).press('Enter');
  await expect(output).toHaveText('Zg==');
  await page.getByRole('radio', { name: 'Decode' }).check();
  await expect(output).toBeHidden();
  await expect(input).toHaveAccessibleName('Base64 text');
  const decode = page.getByRole('button', { name: 'Decode' });
  await input.fill('/w==');
  await decode.click();
  await expect(page.getByRole('status')).toContainText('not valid UTF-8');
  await input.fill('PGI+');
  await decode.click();
  await expect(output).toHaveText('<b>');
  await expect(output.locator('b')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(output).toBeHidden();
  await decode.click();
  await expect(page.getByRole('status')).toHaveText('Result ready.');
  await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible();
});

test('T-FR-B64URL-001–003: mode change removes output and wrong alphabet identifies the field', async ({ page }) => {
  await page.goto('http://127.0.0.1:4329/base64url/');
  const input = page.getByRole('textbox');
  const output = page.locator('pre');
  await input.fill('🌍');
  await page.getByRole('button', { name: 'Encode' }).click();
  await expect(output).toHaveText('8J-MjQ');
  await page.getByRole('radio', { name: 'Decode' }).check();
  await expect(output).toBeHidden();
  await expect(input).toHaveAccessibleName('Base64URL text');
  await input.fill('8J+MjQ==');
  await page.getByRole('button', { name: 'Decode' }).click();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('status')).toContainText('Use Base64URL');
  await input.fill('8J-MjQ==');
  await page.getByRole('button', { name: 'Decode' }).click();
  await expect(output).toHaveText('🌍');
});
