import { describe, expect, it } from 'vitest';
import { parseCompactJwt, parseJwtObject } from '../../src/lib/jwt/parse';
const encode = (text: string) => Buffer.from(text).toString('base64url');
const token = (payload = '{}', header = '{"alg":"HS256"}') => `${encode(header)}.${encode(payload)}.AA`;

describe('DEV-204 strict inspection', () => {
  it('T-FR-DEC-001: parses independently encoded Unicode objects without trusting signatures', () => {
    expect(parseCompactJwt(` \n${token('{"text":"雪"}')}\t`)).toMatchObject({ ok: true, status: 'UNVERIFIED', payload: { text: '雪' } });
  });
  it('T-FR-GEN-014: rejects duplicate decoded names at every depth and malformed JSON', () => {
    for (const text of ['{"exp":1,"\\u0065xp":2}', '{"a":{"x":1,"x":2}}', '{"a":[{"x":1,"x":2}]}', '{"a":1,}', '{"a":01}', '{"a":1e400}', '{"a":"\\q"}', '{}x', 'null', '[]']) {
      expect(() => parseJwtObject(text)).toThrow('Invalid JWT JSON.');
    }
    expect(parseJwtObject('{"a":{"x":1},"b":{"x":2}}')).toEqual({ a: { x: 1 }, b: { x: 2 } });
  });
  it('T-FR-GEN-014: accepts depth 64 and rejects depth 65 including arrays', () => {
    expect(() => parseJwtObject('{"a":'.repeat(64) + '0' + '}'.repeat(64))).not.toThrow();
    expect(() => parseJwtObject('{"a":'.repeat(65) + '0' + '}'.repeat(65))).toThrow();
    expect(() => parseJwtObject('{"a":' + '['.repeat(64) + '0' + ']'.repeat(64) + '}')).toThrow();
  });
  it('T-FR-DEC-001: rejects shape, encoding, UTF-8, unsecured and unsupported input', () => {
    for (const value of ['a.b', 'a.b.c.d.e', token().slice(0, -2), token('{}', '{"alg":"none"}'), token('{}', '{}'), token('{}', '{"alg":"HS256","b64":false}'), token('[]'), token('null'), `${encode('{"alg":"HS256"}')}. _w.AA`, `${encode('{"alg":"HS256"}') }._w.AA`, token().replace('.AA', '.AB'), token().replace('.AA', '.AA=='), token().replace('.AA', '.+/')]) expect(parseCompactJwt(value).ok).toBe(false);
  });
  it('T-FR-GEN-013: exact 64 KiB compact input accepted; overflow rejected', () => {
    const prefix = `${encode('{"alg":"HS256"}')}.${encode('{}')}.`;
    const exact = prefix + 'A'.repeat(65536 - prefix.length);
    expect(parseCompactJwt(exact).ok).toBe(true);
    expect(parseCompactJwt(exact + 'A').ok).toBe(false);
  });
  it('T-SEC-007 / T-FR-DEC-004: treats prototype and remote header fields as inert data', () => {
    const result = parseCompactJwt(token('{"__proto__":{"polluted":true},"constructor":1}', '{"alg":"RS256","jku":"https://invalid.example/keys","x5u":"https://invalid.example/cert"}'));
    expect(result.ok).toBe(true);
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});
