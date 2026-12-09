import { checkByteLength } from './limits';

export function encodeUtf8(text: string): Uint8Array {
  checkByteLength(text.length);
  let length = 0;
  for (const character of text) {
    const point = character.codePointAt(0)!;
    if (point >= 0xd800 && point <= 0xdfff) throw new Error('Unpaired surrogate.');
    if (point <= 0x7f) length++;
    else if (point <= 0x7ff) length += 2;
    else if (point <= 0xffff) length += 3;
    else length += 4;
  }
  checkByteLength(length);
  return new TextEncoder().encode(text);
}

export function decodeUtf8(bytes: Uint8Array): string {
  checkByteLength(bytes.length);
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
}
