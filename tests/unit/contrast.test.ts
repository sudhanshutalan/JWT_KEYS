import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
const palette = new Map([...css.matchAll(/--ui-([\w-]+): light-dark\(#(\w{6}), #(\w{6})\)/g)]
  .map(([, key, light, dark]) => [key, [light, dark]]));

function luminance(hex: string) {
  const [r, g, b] = [0, 2, 4].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test.each([0, 1])('NFR-004: semantic contrast, palette %i', theme => {
  function contrast(foreground: string, background: string, minimum = 4.5) {
    const values = [foreground, background].map(key => luminance(palette.get(key)![theme]));
    expect((Math.max(...values) + 0.05) / (Math.min(...values) + 0.05),
      foreground + ' on ' + background).toBeGreaterThanOrEqual(minimum);
  }
  for (const surface of ['background', 'panel', 'surface', 'selected']) {
    for (const ink of ['text', 'text-secondary', 'text-muted']) contrast(ink, surface);
    contrast('focus', surface, 3);
  }
  contrast('border-control', 'panel', 3);
  for (const color of ['primary', 'primary-hover', 'primary-pressed']) contrast('on-primary', color);
  for (const status of ['success', 'warning', 'error', 'info']) contrast(status, status + '-surface');
  for (const part of ['header', 'payload', 'signature']) contrast('jwt-' + part, 'code-surface');
});
