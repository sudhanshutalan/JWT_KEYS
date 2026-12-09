import { expect, test } from '@playwright/test';
import { gzipSync } from 'node:zlib';

for (const mobile of [false, true]) {
  test(`T-NFR-001/002: homepage lab measurements (${mobile ? 'mobile' : 'desktop'})`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile,
    });
    try {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: mobile ? 4 : 1 });
      if (mobile) await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 100, downloadThroughput: 200000, uploadThroughput: 100000,
      });
      await page.addInitScript(() => {
        const root = document.documentElement;
        // The document element may not exist at document-start.
        let cls = 0;
        for (const type of ['largest-contentful-paint', 'layout-shift']) {
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) {
              const target = root ?? document.documentElement;
              if (type === 'largest-contentful-paint') target.dataset.lcp = String(entry.startTime);
              else {
                const shift = entry.toJSON();
                if (!shift.hadRecentInput) cls += shift.value;
                target.dataset.cls = String(cls);
              }
            }
          }).observe({ type, buffered: true });
        }
      });
      for (const cache of ['cold', 'warm']) {
        await page.goto('http://127.0.0.1:4328/');
        await page.evaluate(() => document.fonts.ready.then(() => true));
        const generate = page.getByRole('button', { name: 'Generate secret' });
        await generate.focus();
        await expect(page.locator('html')).toHaveAttribute('data-lcp', /\d/);
        const metrics = await generate.evaluate(button => {
          if (!(button instanceof HTMLButtonElement)) throw new Error("Expected a button");
          const started = performance.now();
          return new Promise<{ generationMs: number; lcp: number; cls: number }>(resolve => {
            const workspace = button.closest('[data-workspace]')!;
            const observer = new MutationObserver(() => {
              if (workspace.getAttribute('data-phase') !== 'success') return;
              observer.disconnect();
              resolve({ generationMs: performance.now() - started,
                lcp: Number(document.documentElement.dataset.lcp), cls: Number(document.documentElement.dataset.cls ?? 0) });
            });
            observer.observe(workspace, { attributes: true });
            button.click();
          });
        });
        const scripts = await page.locator('script').evaluateAll(nodes =>
          nodes.filter(node => node instanceof HTMLScriptElement).map(node => ({ src: node.src, inline: node.textContent ?? '' })));
        let gzipBytes = 0;
        for (const script of scripts) {
          const body = script.src ? await (await context.request.get(script.src)).body() : script.inline;
          gzipBytes += gzipSync(body).length;
        }
        console.log({ browser: browser.version(), mobile, cache, gzipBytes, ...metrics });
        expect(gzipBytes).toBeLessThanOrEqual(102400);
        expect(metrics.generationMs).toBeLessThan(100);
      }
    } finally {
      await context.close();
    }
  });
}
