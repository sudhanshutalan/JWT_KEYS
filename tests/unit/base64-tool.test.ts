import { expect, it } from 'vitest';
import { convertBase64 } from '../../src/features/base64/convert';
import { MAX_BYTES } from '../../src/lib/encoding/limits';

it.each([['', ''], ['f', 'Zg=='], ['foo', 'Zm9v'], ['🌍', '8J+MjQ==']])(
  'T-FR-B64-001: round trips %s', (input, encoded) => {
    expect(convertBase64(input, 'encode')).toMatchObject({ valid: true, snapshot: encoded });
    expect(convertBase64(encoded, 'decode')).toMatchObject({ valid: true, snapshot: input });
  });
it.each(['Zg=', 'Z===', 'Zh==', '-_==', 'Z g=', 'Zm9v\n'])(
  'T-FR-B64-002: rejects %j', value => expect(convertBase64(value, 'decode').valid).toBe(false));
it('T-FR-B64-003: validates UTF-8 and the byte limit in both modes', () => {
  expect(convertBase64('/w==', 'decode')).toMatchObject({ valid: false, message: expect.stringContaining('UTF-8') });
  const exact = 'é'.repeat(MAX_BYTES / 2);
  const encoded = Buffer.from(exact).toString('base64');
  expect(convertBase64(exact, 'encode')).toMatchObject({ snapshot: encoded });
  expect(convertBase64(encoded, 'decode')).toMatchObject({ snapshot: exact });
  expect(convertBase64(exact + 'x', 'encode').valid).toBe(false);
  expect(convertBase64(Buffer.from(exact + 'x').toString('base64'), 'decode').valid).toBe(false);
});

it.each(['', 'f', 'foo', '🌍', 'a߿'])('T-FR-B64URL-001: matches independent codec for %j', input => {
  const encoded = Buffer.from(input).toString('base64url');
  expect(convertBase64(input, 'encode', 'base64url')).toMatchObject({ snapshot: encoded });
  for (const value of [encoded, encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')]) {
    expect(convertBase64(value, 'decode', 'base64url')).toMatchObject({ snapshot: input });
  }
});

it.each(['+', '/w==', '-/8', 'A', 'Zg=', 'Z=g=', 'Zh', 'Zh==', 'Zg\n'])(
  'T-FR-B64URL-002: rejects %j', value => expect(convertBase64(value, 'decode', 'base64url').valid).toBe(false));

it('T-FR-B64URL-003: strict UTF-8 and byte limits', () => {
  expect(convertBase64('_w', 'decode', 'base64url')).toMatchObject({ valid: false, message: expect.stringContaining('UTF-8') });
  const exact = 'é'.repeat(MAX_BYTES / 2);
  const encoded = Buffer.from(exact).toString('base64url');
  expect(convertBase64(exact, 'encode', 'base64url')).toMatchObject({ snapshot: encoded });
  expect(convertBase64(encoded, 'decode', 'base64url')).toMatchObject({ snapshot: exact });
  expect(convertBase64(exact + 'x', 'encode', 'base64url').valid).toBe(false);
  expect(convertBase64(Buffer.from(exact + 'x').toString('base64url'), 'decode', 'base64url').valid).toBe(false);
});
