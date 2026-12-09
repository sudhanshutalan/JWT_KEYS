import { expect, it } from 'vitest';
import { formatNumericDate } from '../../src/features/jwt-decoder/dates';
it('T-FR-DEC-003: UTC dates include zero, negative and fractional seconds; invalid values are safe', () => {
  expect(formatNumericDate(0)).toBe('1970-01-01T00:00:00.000Z');
  expect(formatNumericDate(-0.5)).toBe('1969-12-31T23:59:59.500Z');
  expect(formatNumericDate(1e20)).toBe('Unrepresentable NumericDate');
  expect(formatNumericDate('0')).toBe('Invalid NumericDate');
});
