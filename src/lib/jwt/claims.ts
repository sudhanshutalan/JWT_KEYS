import { parseJwtObject, type JsonObject } from './parse';
import { encodeUtf8 } from '../encoding/utf8';

export const registeredClaims = ['iss', 'sub', 'aud', 'exp', 'nbf', 'iat', 'jti'] as const;
export type RegisteredClaim = typeof registeredClaims[number];
export type CheckStatus = 'pass' | 'fail' | 'absent' | 'not-requested';
export interface ClaimsPolicy {
  tolerance: number;
  issuer?: string;
  audience?: string;
  required: readonly RegisteredClaim[];
}
export interface ClaimsReport {
  types: 'pass' | 'fail';
  time: Record<'exp' | 'nbf' | 'iat', CheckStatus>;
  policy: Record<'issuer' | 'audience' | 'required', CheckStatus>;
  warnings: ('missing-exp' | 'future-iat')[];
  passes: boolean;
}

function validClaim(payload: JsonObject, claim: RegisteredClaim): boolean {
  const value = payload[claim];
  if (claim === 'exp' || claim === 'nbf' || claim === 'iat') return typeof value === 'number' && Number.isFinite(value);
  if (claim === 'aud') return typeof value === 'string' || (Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'string'));
  return typeof value === 'string';
}

export function validClaimTypes(payload: JsonObject): boolean {
  return registeredClaims.every(claim => !Object.hasOwn(payload, claim) || validClaim(payload, claim));
}

export function parseSigningPayload(input: string, nowSeconds: number): { payload: JsonObject; warnings: 'already-expired'[] } {
  try {
    if (!Number.isFinite(nowSeconds) || input.length > 32768 || encodeUtf8(input).length > 32768) throw new Error();
    const payload = parseJwtObject(input);
    if (!validClaimTypes(payload)) throw new Error();
    if (typeof payload.nbf === 'number' && typeof payload.exp === 'number' && payload.nbf >= payload.exp) throw new Error();
    return { payload, warnings: typeof payload.exp === 'number' && nowSeconds >= payload.exp ? ['already-expired'] : [] };
  } catch { throw new Error('Invalid signing payload.'); }
}

// Caller captures the clock once. Signature verification deliberately does not call this function.
export function validateClaims(payload: JsonObject, policy: ClaimsPolicy, nowSeconds: number): ClaimsReport {
  if (!Number.isFinite(nowSeconds) || !Number.isInteger(policy.tolerance) || policy.tolerance < 0 || policy.tolerance > 300 ||
    policy.required.some(claim => !registeredClaims.includes(claim))) throw new Error('Invalid claims policy or clock.');
  const warnings: ClaimsReport['warnings'] = [];
  const date = (name: 'exp' | 'nbf' | 'iat'): CheckStatus => {
    if (!Object.hasOwn(payload, name)) return 'absent';
    const value = payload[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) return 'fail';
    if (name === 'exp') return nowSeconds >= value + policy.tolerance ? 'fail' : 'pass';
    if (name === 'nbf') return nowSeconds + policy.tolerance < value ? 'fail' : 'pass';
    if (value > nowSeconds + policy.tolerance) warnings.push('future-iat');
    return 'pass';
  };
  const time = { exp: date('exp'), nbf: date('nbf'), iat: date('iat') };
  if (time.exp === 'absent') warnings.push('missing-exp');
  const checks: ClaimsReport['policy'] = {
    issuer: !policy.issuer ? 'not-requested' : payload.iss === policy.issuer ? 'pass' : 'fail',
    audience: !policy.audience ? 'not-requested' : (payload.aud === policy.audience ||
      (Array.isArray(payload.aud) && payload.aud.includes(policy.audience))) ? 'pass' : 'fail',
    required: policy.required.length === 0 ? 'not-requested' : policy.required.every(claim => Object.hasOwn(payload, claim) && validClaim(payload, claim)) ? 'pass' : 'fail',
  };
  const types = validClaimTypes(payload) ? 'pass' : 'fail';
  return { types, time, policy: checks, warnings, passes: types === 'pass' && !Object.values(time).includes('fail') && !Object.values(checks).includes('fail') };
}
