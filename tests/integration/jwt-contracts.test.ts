import { createHmac, generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { build } from 'vite';
import { decodeHmacKey, importRsaPublicKey } from '../../src/lib/jwt/keys';
import { verifySignature } from '../../src/lib/jwt/verify';
import { validateClaims } from '../../src/lib/jwt/claims';
import { hmacAlgorithms, minimumKeyBytes } from '../../src/lib/jwt/algorithms';

const segment = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
const spki = pair.publicKey.export({ format: 'pem', type: 'spki' }).toString();
const jwk = pair.publicKey.export({ format: 'jwk' });

describe('DEV-301 independent Node crypto oracle (synthetic fixtures only)', () => {
  for (const algorithm of hmacAlgorithms) {
    it(`T-FR-SIGN-002 / T-FR-VERIFY-004: ${algorithm} independent expired signature`, async () => {
      const key = decodeHmacKey('a'.repeat(minimumKeyBytes[algorithm]), 'utf8', algorithm);
      const input = `${segment({ alg: algorithm, typ: 'JWT' })}.${segment({ exp: 10 })}`;
      const token = `${input}.${createHmac(`sha${algorithm.slice(2)}`, key).update(input).digest('base64url')}`;
      expect(await verifySignature(token, { algorithm, key })).toEqual({ status: 'pass' });
      expect(validateClaims({ exp: 10 }, { tolerance: 0, required: [] }, 10).passes).toBe(false);
      expect((await verifySignature(token, { algorithm, key: new Uint8Array(key.length) })).status).toBe('fail');
      const tampered = token.replace(segment({ exp: 10 }), segment({ exp: 11 }));
      expect((await verifySignature(tampered, { algorithm, key })).status).toBe('fail');
    });
  }

  it('T-FR-VERIFY-003/004: public SPKI/JWK independently signed RS256; no private or weak key', async () => {
    const input = `${segment({ alg: 'RS256' })}.${segment({ sub: 'synthetic' })}`;
    const token = `${input}.${sign('RSA-SHA256', Buffer.from(input), pair.privateKey).toString('base64url')}`;
    for (const [text, format] of [[spki, 'spki'], [JSON.stringify(jwk), 'jwk']] as const) {
      const key = await importRsaPublicKey(text, format);
      expect(key.extractable).toBe(false);
      expect(await verifySignature(token, { algorithm: 'RS256', key })).toEqual({ status: 'pass' });
    }
    const weak = generateKeyPairSync('rsa', { modulusLength: 1024 });
    await expect(importRsaPublicKey(weak.publicKey.export({ type: 'spki', format: 'pem' }).toString(), 'spki')).rejects.toThrow('Invalid RSA public key.');
    for (const extra of [{ d: 'AA' }, { oth: [] }, { alg: 'HS256' }, { use: 'enc' }, { key_ops: ['sign'] }, { n: 'AA' }, { e: 'AA' }]) {
      await expect(importRsaPublicKey(JSON.stringify({ ...jwk, ...extra }), 'jwk')).rejects.toThrow('Invalid RSA public key.');
    }
    await expect(importRsaPublicKey(`${spki}garbage`, 'spki')).rejects.toThrow();
    await expect(importRsaPublicKey('{"kty":"RSA","kty":"RSA"}', 'jwk')).rejects.toThrow();
    await expect(importRsaPublicKey('x'.repeat(32769), 'jwk')).rejects.toThrow();
  });

  it('T-FR-VERIFY-002: rejects algorithm mismatch and critical headers', async () => {
    const key = new Uint8Array(64).fill(7);
    for (const header of [{ alg: 'HS512' }, { alg: 'HS256', crit: ['custom'], custom: true }, { alg: 'none' }, { alg: 'HS256', b64: false }]) {
      const input = `${segment(header)}.${segment({})}`;
      const token = `${input}.${createHmac('sha256', key).update(input).digest('base64url')}`;
      expect((await verifySignature(token, { algorithm: 'HS256', key })).status).toBe('fail');
    }
  });

  it('T-SEC-002/010: browser bundle has no Node shims or external runtime imports', async () => {
    const result = await build({ configFile: false, logLevel: 'silent', build: { write: false, lib: { entry: 'src/lib/jwt/keys.ts', formats: ['es'] } } });
    const outputs = Array.isArray(result) ? result : [result];
    for (const output of outputs) {
      if (!('output' in output)) throw new Error('Expected bundle.');
      for (const chunk of output.output) {
        if (chunk.type !== 'chunk') continue;
        expect(chunk.imports).toEqual([]);
        expect(chunk.code).not.toMatch(/node:|__vite-browser-external|\bBuffer\b|\bprocess\./u);
      }
    }
  });
});
