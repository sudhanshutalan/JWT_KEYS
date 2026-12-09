import { checkByteLength, MAX_BYTES } from './limits';

export function encodeBase64(bytes: Uint8Array): string {
  checkByteLength(bytes.length);
  let binary = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function decodeBase64(text: string): Uint8Array {
  if (text.length > 4 * Math.ceil(MAX_BYTES / 3)) throw new RangeError('Base64 input too large.');
  const padding = text.endsWith('==') ? 2 : Number(text.endsWith('='));
  checkByteLength(text.length / 4 * 3 - padding);
  if (text.length % 4 || /[^A-Za-z0-9+/=]/u.test(text)) throw new Error('Invalid Base64.');
  let binary: string;
  try {
    binary = atob(text);
  } catch {
    throw new Error('Invalid Base64.');
  }
  if (btoa(binary) !== text) throw new Error('Noncanonical Base64.');
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}
