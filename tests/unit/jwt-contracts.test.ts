import { expect, it } from 'vitest';
import { decodeHmacKey } from '../../src/lib/jwt/keys';
import { hmacAlgorithms, minimumKeyBytes } from '../../src/lib/jwt/algorithms';
import { parseSigningPayload, validateClaims, validClaimTypes } from '../../src/lib/jwt/claims';
import type { JsonObject } from '../../src/lib/jwt/parse';

it('T-FR-SIGN-002: strict explicit encodings and byte bounds', () => {
  for (const algorithm of hmacAlgorithms) {
    const size = minimumKeyBytes[algorithm];
    expect(() => decodeHmacKey('a'.repeat(size - 1), 'utf8', algorithm)).toThrow();
    expect(decodeHmacKey('a'.repeat(size), 'utf8', algorithm)).toHaveLength(size);
    expect(decodeHmacKey('é'.repeat(size / 2), 'utf8', algorithm)).toHaveLength(size);
  }
  const bytes = Buffer.alloc(32, 255);
  for (const encoding of ['hex', 'base64', 'base64url'] as const) expect(decodeHmacKey(bytes.toString(encoding), encoding, 'HS256')).toEqual(new Uint8Array(bytes));
  expect(decodeHmacKey('a'.repeat(1024), 'utf8', 'HS256')).toHaveLength(1024);
  for (const text of ['a'.repeat(1025), '\ud800', 'x'.repeat(32769)]) expect(() => decodeHmacKey(text, 'utf8', 'HS256')).toThrow();
  expect(() => decodeHmacKey('zz'.repeat(32), 'hex', 'HS256')).toThrow();
  expect(() => decodeHmacKey('a'.repeat(43), 'base64', 'HS256')).toThrow();
});

it('T-FR-VERIFY-005: fixed clock, equality/tolerance and future iat', () => {
  const policy = { tolerance: 10, required: [] };
  expect(validateClaims({ exp: 90, nbf: 110, iat: 111 }, policy, 100)).toMatchObject({ time: { exp: 'fail', nbf: 'pass', iat: 'pass' }, warnings: ['future-iat'], passes: false });
  expect(validateClaims({ exp: 91, nbf: 110 }, policy, 100).passes).toBe(true);
  expect(validateClaims({ nbf: 111 }, policy, 100).time.nbf).toBe('fail');
  expect(validateClaims({}, policy, 100)).toMatchObject({ warnings: ['missing-exp'], time: { exp: 'absent' }, passes: true });
  for (const tolerance of [-1, 301, 0.5, NaN]) expect(() => validateClaims({}, { tolerance, required: [] }, 0)).toThrow();
});

it('T-FR-VERIFY-006/007: registered types, required claims and exact policy', () => {
  const invalid: JsonObject[] = [{ exp: '1' }, { iat: Infinity }, { aud: [] }, { aud: ['a', 1] }, { iss: null }, { sub: 1 }, { jti: false }];
  for (const payload of invalid) expect(validClaimTypes(payload)).toBe(false);
  expect(validateClaims({ iss: 'Issuer', aud: ['a', 'b'] }, { tolerance: 0, issuer: 'Issuer', audience: 'b', required: ['iss'] }, 0).passes).toBe(true);
  expect(validateClaims({ iss: 'Issuer' }, { tolerance: 0, issuer: 'issuer', required: ['exp'] }, 0)).toMatchObject({ policy: { issuer: 'fail', required: 'fail' }, passes: false });
});

it('T-FR-SIGN-001/004: bounded payload, duplicate claims, chronology, no automatic claims', () => {
  expect(parseSigningPayload('{"custom":true}', 100)).toEqual({ payload: { custom: true }, warnings: [] });
  expect(parseSigningPayload('{"exp":100}', 100).warnings).toEqual(['already-expired']);
  for (const input of ['[]', '{"exp":1,"exp":2}', '{"exp":"1"}', '{"nbf":1,"exp":1}', JSON.stringify({ text: 'é'.repeat(16384) })]) expect(() => parseSigningPayload(input, 100)).toThrow('Invalid signing payload.');
});
