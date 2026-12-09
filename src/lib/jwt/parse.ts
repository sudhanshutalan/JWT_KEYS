import { decodeBase64Url } from '../encoding/base64url';
import { decodeUtf8 } from '../encoding/utf8';

export const MAX_JWT_BYTES = 64 * 1024;
export const MAX_JSON_DEPTH = 64;
export type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;
export interface JsonObject { [key: string]: JsonValue }

// Tokenize before JSON.parse: revivers cannot see overwritten duplicate members.
// Native JSON.parse validates each scalar; recursion is bounded before descent.
export function parseJwtObject(text: string): JsonObject {
  if (text.length > MAX_JWT_BYTES) throw new Error('JSON input too large.');
  let position = 0;
  const fail = (): never => { throw new Error('Invalid JWT JSON.'); };
  const whitespace = () => { while (/[\x20\t\r\n]/u.test(text[position] ?? '') && position < text.length) position++; };
  function string(): string {
    const start = position++;
    while (position < text.length) {
      const character = text[position++];
      if (character === '\\') position++;
      else if (character === '"') {
        const value: unknown = JSON.parse(text.slice(start, position));
        if (typeof value !== 'string') return fail();
        return value;
      }
    }
    return fail();
  }
  function value(depth: number): void {
    whitespace();
    const character = text[position];
    if (character === '{' || character === '[') {
      if (depth >= MAX_JSON_DEPTH) fail();
      const object = character === '{';
      const end = object ? '}' : ']';
      const names = new Set<string>();
      position++;
      whitespace();
      if (text[position] === end) { position++; return; }
      while (position < text.length) {
        if (object) {
          whitespace();
          if (text[position] !== '"') fail();
          const name = string();
          if (names.has(name)) fail();
          names.add(name);
          whitespace();
          if (text[position++] !== ':') fail();
        }
        value(depth + 1);
        whitespace();
        const separator = text[position++];
        if (separator === end) return;
        if (separator !== ',') fail();
      }
      fail();
    } else if (character === '"') string();
    else {
      const start = position;
      while (position < text.length && !/[\x20\t\r\n,}\]]/u.test(text[position]!)) position++;
      const scalar: unknown = JSON.parse(text.slice(start, position));
      if (typeof scalar === 'number' && !Number.isFinite(scalar)) fail();
      if (scalar !== null && typeof scalar !== 'number' && typeof scalar !== 'boolean') fail();
    }
  }
  try {
    whitespace();
    if (text[position] !== '{') fail();
    value(0);
    whitespace();
    if (position !== text.length) fail();
    // Shape and every value were validated above; native parsing keeps __proto__ inert.
    return JSON.parse(text) as JsonObject;
  } catch { return fail(); }
}

export type ParsedJwtResult =
  | { ok: true; status: 'UNVERIFIED'; header: JsonObject; payload: JsonObject; signature: string }
  | { ok: false; error: string };

export function parseCompactJwt(input: string): ParsedJwtResult {
  // Compact input is ASCII; reject raw oversize before trim, split, or decoding.
  if (input.length > MAX_JWT_BYTES) return { ok: false, error: 'JWT exceeds the 64 KiB limit.' };
  const token = input.trim();
  const segments = token.split('.');
  if (segments.length === 5) return { ok: false, error: 'JWE is not supported.' };
  if (segments.length !== 3 || segments.some((part) => !part)) return { ok: false, error: 'Expected three nonempty compact JWT segments.' };
  try {
    const [headerSegment, payloadSegment, signature] = segments as [string, string, string];
    const header = parseJwtObject(decodeUtf8(decodeBase64Url(headerSegment, 'forbidden')));
    const payload = parseJwtObject(decodeUtf8(decodeBase64Url(payloadSegment, 'forbidden')));
    decodeBase64Url(signature, 'forbidden');
    if (header.alg === 'none') return { ok: false, error: 'Unsecured JWTs are not supported.' };
    if (typeof header.alg !== 'string' || !header.alg || header.b64 === false) throw new Error();
    return { ok: true, status: 'UNVERIFIED', header, payload, signature };
  } catch { return { ok: false, error: 'Invalid JWT encoding, JSON, or header.' }; }
}
