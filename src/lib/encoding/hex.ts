import { checkByteLength } from './limits';

export function encodeHex(bytes: Uint8Array): string {
  checkByteLength(bytes.length);
  let result = '';
  for (const byte of bytes) result += byte.toString(16).padStart(2, '0');
  return result;
}

export function decodeHex(text: string): Uint8Array {
  checkByteLength(text.length / 2);
  if (text.length % 2 || /[^0-9a-f]/u.test(text)) throw new Error('Invalid lowercase hex.');
  const bytes = new Uint8Array(text.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(text.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}
