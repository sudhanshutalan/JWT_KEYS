import { compactVerify } from 'jose/jws/compact/verify';
import { isVerificationAlgorithm, minimumKeyBytes, type HmacAlgorithm, type VerificationAlgorithm } from './algorithms';
import { parseCompactJwt } from './parse';

export type VerificationKey =
  | { algorithm: HmacAlgorithm; key: Uint8Array }
  | { algorithm: 'RS256'; key: CryptoKey };
export type SignatureResult = { status: 'pass' } | { status: 'fail'; error: 'Signature verification failed.' };

export async function verifySignature(token: string, trusted: VerificationKey): Promise<SignatureResult> {
  try {
    const parsed = parseCompactJwt(token);
    const algorithm: VerificationAlgorithm = trusted.algorithm;
    if (!isVerificationAlgorithm(algorithm) || !parsed.ok || parsed.header.alg !== algorithm || Object.hasOwn(parsed.header, 'crit')) throw new Error();
    if (trusted.algorithm === 'RS256') {
      const key = trusted.key;
      if (!(key instanceof CryptoKey) || key.type !== 'public' || key.algorithm.name !== 'RSASSA-PKCS1-v1_5' ||
        !('modulusLength' in key.algorithm) || typeof key.algorithm.modulusLength !== 'number' || key.algorithm.modulusLength < 2048) throw new Error();
    } else if (!(trusted.key instanceof Uint8Array) || trusted.key.length < minimumKeyBytes[trusted.algorithm] || trusted.key.length > 1024) throw new Error();
    await compactVerify(token.trim(), trusted.key, { algorithms: [algorithm] });
    return { status: 'pass' };
  } catch { return { status: 'fail', error: 'Signature verification failed.' }; }
}
