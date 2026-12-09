import { expect, it, vi } from 'vitest';
import { initialConsent, permitsVendor, vendors, type Consent } from '../../src/config/integrations';
import { safeEvent, track } from '../../src/lib/analytics/tracking';

it('T-SEC-004 / T-OPS-009: consent alone cannot activate any vendor', () => {
  const send = vi.fn();
  for (const state of ['unknown', 'denied', 'granted'] as const) {
    const consent: Consent = { analytics: state, advertising: state, replay: state };
    for (const vendor of Object.keys(vendors) as (keyof typeof vendors)[]) {
      expect(permitsVendor(vendor, consent)).toBe(false);
    }
    track({ event: 'theme_change', theme: 'light' }, consent, send);
  }
  expect(send).not.toHaveBeenCalled();
  expect(initialConsent.analytics).toBe('unknown');
});

it('ST-013: project only reviewed fields and reject non-registry IDs', () => {
  const input = { event: 'tool_result', tool_id: 'jwt-decoder', result: 'success', text: 'synthetic-canary' } as const;
  expect(safeEvent(input)).toEqual({ event: 'tool_result', tool_id: 'jwt-decoder', result: 'success' });
  expect(safeEvent({ ...input, tool_id: 'synthetic-canary' })).toBeUndefined();
});
