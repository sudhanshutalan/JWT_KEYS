import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { catalog } from '../../src/lib/catalog/build';
import { validateHtmlOutput } from '../../src/lib/catalog/validate-output';

it('T-OPS-001: serves the published HTML manifest without private test or report artifacts', () => {
  const entries = readdirSync('dist', { recursive: true, encoding: 'utf8' });
  validateHtmlOutput(catalog.getPublishedRoutes(), entries);
  const privatePath = /(^|\/)(tests?|fixtures?|evidence|test-results|playwright-report|coverage|docs|\.git|\.github)(\/|$)/i;
  for (const entry of entries) {
    expect(entry).not.toMatch(privatePath);
    expect(entry).not.toMatch(/\.(?:test|spec)\.[jt]sx?$|\.(?:astro|pem|key|zip|trace|har)$/i);
  }
});

it('T-SEC-010: published text assets contain no private key blocks or browser fixture canary', () => {
  for (const entry of readdirSync('dist', { recursive: true, encoding: 'utf8' })) {
    if (!/\.(?:html|js|json|svg|css|txt|xml|map)$/i.test(entry)) continue;
    const content = readFileSync(join('dist', entry), 'utf8');
    expect(content.includes("synthetic-canary-011"), entry).toBe(false);
    expect(/-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/.test(content), entry).toBe(false);
  }
});
