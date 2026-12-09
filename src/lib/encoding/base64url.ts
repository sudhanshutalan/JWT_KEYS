import { decodeBase64, encodeBase64 } from './base64';
import { checkByteLength, MAX_BYTES } from './limits';

export function encodeBase64Url(bytes: Uint8Array): string {
  return encodeBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeBase64Url(text: string, padding: 'optional' | 'forbidden' = 'optional'): Uint8Array {
  if (text.length > 4 * Math.ceil(MAX_BYTES / 3)) throw new RangeError('Base64URL input too large.');
  if (/[^A-Za-z0-9_=-]/u.test(text)) throw new Error('Invalid Base64URL.');
  const padded = text.includes('=');
  if (padded && padding === 'forbidden') throw new Error('Unexpected Base64URL padding.');
  const digits = padded ? text.indexOf('=') : text.length;
  checkByteLength(Math.floor(digits * 3 / 4));
  const standard = text.replace(/-/g, '+').replace(/_/g, '/');
  return decodeBase64(padded ? standard : standard.padEnd(4 * Math.ceil(digits / 4), '='));
}
