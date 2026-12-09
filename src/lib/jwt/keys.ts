import { importJWK, importSPKI } from 'jose/key/import';
import { decodeBase64 } from '../encoding/base64';
import { decodeBase64Url } from '../encoding/base64url';
import { decodeHex } from '../encoding/hex';
import { encodeUtf8 } from '../encoding/utf8';
import { isHmacAlgorithm, minimumKeyBytes, type HmacAlgorithm, type KeyEncoding } from './algorithms';
import { parseJwtObject } from './parse';

const MAX_KEY_INPUT = 32 * 1024;
function boundInput(input: string): void {
  if (input.length > MAX_KEY_INPUT || encodeUtf8(input).length > MAX_KEY_INPUT) throw new Error('Invalid key.');
}

export function decodeHmacKey(input: string, encoding: KeyEncoding, algorithm: HmacAlgorithm): Uint8Array {
  try {
    boundInput(input);
    if (!isHmacAlgorithm(algorithm)) throw new Error();
    let bytes: Uint8Array;
    switch (encoding) {
      case 'utf8': bytes = encodeUtf8(input); break;
      case 'hex': bytes = decodeHex(input); break;
      case 'base64': bytes = decodeBase64(input); break;
      case 'base64url': bytes = decodeBase64Url(input); break;
      default: throw new Error();
    }
    if (bytes.length < minimumKeyBytes[algorithm] || bytes.length > 1024) throw new Error();
    return bytes;
  } catch { throw new Error('Invalid HMAC key or encoding.'); }
}

export async function importRsaPublicKey(input: string, format: 'spki' | 'jwk'): Promise<CryptoKey> {
  try {
    boundInput(input);
    let key: CryptoKey | Uint8Array;
    if (format === 'spki') {
      const pem = input.trim();
      const match = /^-----BEGIN PUBLIC KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)\r?\n-----END PUBLIC KEY-----$/u.exec(pem);
      if (!match) throw new Error();
      decodeBase64(match[1]!.replace(/[\r\n]/gu, ''));
      key = await importSPKI(pem, 'RS256', { extractable: false });
    } else if (format === 'jwk') {
      const jwk = parseJwtObject(input);
      if (jwk.kty !== 'RSA' || typeof jwk.n !== 'string' || typeof jwk.e !== 'string') throw new Error();
      if (['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth', 'k'].some(field => Object.hasOwn(jwk, field))) throw new Error();
      if (Object.hasOwn(jwk, 'alg') && jwk.alg !== 'RS256') throw new Error();
      if (Object.hasOwn(jwk, 'use') && jwk.use !== 'sig') throw new Error();
      if (Object.hasOwn(jwk, 'key_ops') && (!Array.isArray(jwk.key_ops) || jwk.key_ops.length !== 1 || jwk.key_ops[0] !== 'verify')) throw new Error();
      const modulus = decodeBase64Url(jwk.n, 'forbidden');
      const exponent = decodeBase64Url(jwk.e, 'forbidden');
      if (!modulus.length || modulus[0] === 0 || !exponent.length || exponent[0] === 0) throw new Error();
      // Only pass the validated public material, never token-controlled key locations.
      key = await importJWK({ kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256' }, 'RS256', { extractable: false });
    } else throw new Error();
    if (!(key instanceof CryptoKey) || key.type !== 'public' || !key.usages.includes('verify')) throw new Error();
    const algorithm = key.algorithm;
    if (algorithm.name !== 'RSASSA-PKCS1-v1_5' || !('modulusLength' in algorithm) ||
      typeof algorithm.modulusLength !== 'number' || algorithm.modulusLength < 2048) throw new Error();
    return key;
  } catch { throw new Error('Invalid RSA public key.'); }
}
