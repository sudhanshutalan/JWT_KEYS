import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomBytes } from '../../src/lib/crypto/random';
import { encodeUtf8, decodeUtf8 } from '../../src/lib/encoding/utf8';
import { encodeHex, decodeHex } from '../../src/lib/encoding/hex';
import { encodeBase64, decodeBase64 } from '../../src/lib/encoding/base64';
import { encodeBase64Url, decodeBase64Url } from '../../src/lib/encoding/base64url';

afterEach(() => vi.unstubAllGlobals());

describe('DEV-101 shared byte contracts', () => {
  it.each([
    ['', ''], ['f', 'Zg=='], ['fo', 'Zm8='], ['foo', 'Zm9v'],
    ['foob', 'Zm9vYg=='], ['fooba', 'Zm9vYmE='], ['foobar', 'Zm9vYmFy'],
  ])('RFC 4648: %j', (text, expected) => {
    const bytes = encodeUtf8(text);
    expect(encodeBase64(bytes)).toBe(expected);
    expect(decodeBase64(expected)).toEqual(bytes);
    const url = expected.replace(/=/g, '');
    expect(encodeBase64Url(bytes)).toBe(url);
    expect(decodeBase64Url(url)).toEqual(bytes);
    expect(decodeBase64Url(expected)).toEqual(bytes);
  });

  it('preserves UTF-8, including initial BOM, NUL and combining marks', () => {
    const text = '\uFEFFcafé😀e\u0301\0';
    const hex = 'efbbbf636166c3a9f09f988065cc8100';
    expect(encodeHex(encodeUtf8(text))).toBe(hex);
    expect(decodeUtf8(decodeHex(hex))).toBe(text);
    expect(() => encodeUtf8('\uD800')).toThrow();
    expect(() => decodeUtf8(decodeBase64('/w=='))).toThrow();
  });

  it('rejects malformed and noncanonical inputs', () => {
    const bytes = Uint8Array.of(251, 255);
    expect(encodeBase64(bytes)).toBe('+/8=');
    expect(encodeBase64Url(bytes)).toBe('-_8');
    expect(decodeBase64Url('-_8', 'forbidden')).toEqual(bytes);
    expect(() => decodeBase64Url('-_8=', 'forbidden')).toThrow();
    for (const value of ['Zg=', 'Z===', 'Zh==', 'Zm9=', 'Z g=', 'Zg==\n', 'ab=c']) {
      expect(() => decodeBase64(value)).toThrow();
      expect(() => decodeBase64Url(value)).toThrow();
    }
    for (const value of ['Zg', '-_8=']) expect(() => decodeBase64(value)).toThrow();
    for (const value of ['a', 'a+_/', 'Zh']) expect(() => decodeBase64Url(value)).toThrow();
    for (const value of ['a', '0xff', 'xz', '00\n']) expect(() => decodeHex(value)).toThrow();
  });

  it('T-FR-GEN-013: exact byte cap and overflow, including multibyte and encoded inputs', () => {
    const limit = 1024 * 1024;
    const text = 'é'.repeat(limit / 2);
    const bytes = encodeUtf8(text);
    expect(bytes.length).toBe(limit);
    expect(() => encodeUtf8(text + 'x')).toThrow();
    for (const [encode, decode] of [[encodeHex, decodeHex], [encodeBase64, decodeBase64],
      [encodeBase64Url, decodeBase64Url]] as const) {
      expect(decode(encode(bytes)).length).toBe(limit);
      expect(() => encode(new Uint8Array(limit + 1))).toThrow();
    }
    const oversized = Buffer.alloc(limit + 1);
    expect(() => decodeBase64(oversized.toString('base64'))).toThrow();
    expect(() => decodeBase64Url(oversized.toString('base64url'))).toThrow();
    expect(() => decodeHex(oversized.toString('hex'))).toThrow();
  });

  it('T-FR-SECRET-003: raw byte counts determine encoded lengths', () => {
    for (const [count, hex, base64, url] of [[32, 64, 44, 43], [48, 96, 64, 64], [64, 128, 88, 86]]) {
      const bytes = new Uint8Array(count);
      expect([encodeHex(bytes).length, encodeBase64(bytes).length, encodeBase64Url(bytes).length])
        .toEqual([hex, base64, url]);
    }
  });

  it('T-SEC-002: calls native RNG once per request with a fresh bounded array', () => {
    vi.stubGlobal('isSecureContext', true);
    const native = globalThis.crypto;
    const getRandomValues = vi.fn((bytes: Uint8Array) => native.getRandomValues(bytes));
    vi.stubGlobal('crypto', { getRandomValues });
    for (const length of [0, -1, 1.5, NaN, Infinity, 1025]) expect(() => randomBytes(length)).toThrow();
    expect(getRandomValues).not.toHaveBeenCalled();
    expect(randomBytes(1)).toHaveLength(1);
    expect(randomBytes(1024)).toHaveLength(1024);
    expect(randomBytes(1)).not.toBe(getRandomValues.mock.calls[0][0]);
    expect(getRandomValues).toHaveBeenCalledTimes(3);
  });

  it('fails closed on insecure context, missing or failing RNG', () => {
    vi.stubGlobal('isSecureContext', false);
    expect(() => randomBytes(32)).toThrow('Secure context required');
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('crypto', undefined);
    expect(() => randomBytes(32)).toThrow('Secure random generation unavailable');
    vi.stubGlobal('crypto', { getRandomValues() { throw new Error('synthetic private detail'); } });
    expect(() => randomBytes(32)).toThrow('Secure random generation unavailable');
  });
});
