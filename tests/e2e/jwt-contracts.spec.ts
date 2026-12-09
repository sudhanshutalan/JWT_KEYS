import { test, expect } from '@playwright/test';
import { createHmac, generateKeyPairSync, sign } from 'node:crypto';
import { build } from 'vite';
import type * as Contracts from '../fixtures/jwt-contracts';

declare global { interface Window { jwtContracts: typeof Contracts } }

test('DEV-301 / T-SEC-002: browser Web Crypto verifies independent fixtures without key fetching', async ({ page }) => {
  const bundle = await build({ configFile: false, logLevel: 'silent', build: { write: false, lib: { entry: 'tests/fixtures/jwt-contracts.ts', name: 'jwtContracts', formats: ['iife'] } } });
  const outputs = Array.isArray(bundle) ? bundle : [bundle];
  await page.goto('/');
  for (const output of outputs) {
    if (!('output' in output)) throw new Error('Expected bundle.');
    for (const chunk of output.output) if (chunk.type === 'chunk') await page.addScriptTag({ content: chunk.code });
  }
  const segment = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const input = `${segment({ alg: 'HS256', jku: 'https://invalid.example/never-fetch' })}.${segment({ exp: 0 })}`;
  const token = `${input}.${createHmac('sha256', 'a'.repeat(32)).update(input).digest('base64url')}`;
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const rsaInput = `${segment({ alg: 'RS256' })}.${segment({})}`;
  const rsaToken = `${rsaInput}.${sign('RSA-SHA256', Buffer.from(rsaInput), pair.privateKey).toString('base64url')}`;
  const requests: string[] = [];
  page.on('request', request => { if (request.url().includes('invalid.example')) requests.push(request.url()); });
  const result = await page.evaluate(async ({ token, rsaToken, jwk }) => {
    const api = window.jwtContracts;
    const key = api.decodeHmacKey('a'.repeat(32), 'utf8', 'HS256');
    return {
      hmac: await api.verifySignature(token, { algorithm: 'HS256', key }),
      claims: api.validateClaims({ exp: 0 }, { tolerance: 0, required: [] }, 1).passes,
      rsa: await api.verifySignature(rsaToken, { algorithm: 'RS256', key: await api.importRsaPublicKey(jwk, 'jwk') }),
    };
  }, { token, rsaToken, jwk: JSON.stringify(pair.publicKey.export({ format: 'jwk' })) });
  expect(result).toEqual({ hmac: { status: 'pass' }, claims: false, rsa: { status: 'pass' } });
  expect(requests).toEqual([]);
});
