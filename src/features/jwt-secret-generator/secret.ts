import { randomBytes } from '../../lib/crypto/random';
import { encodeBase64 } from '../../lib/encoding/base64';
import { encodeBase64Url } from '../../lib/encoding/base64url';
import { encodeHex } from '../../lib/encoding/hex';

export const minimumBytes = { HS256: 32, HS384: 48, HS512: 64 } as const;
const encoders = { Base64URL: encodeBase64Url, Base64: encodeBase64, Hex: encodeHex };

export function checkSettings(algorithm: string, length: number, format: string) {
  if (!(algorithm === 'HS256' || algorithm === 'HS384' || algorithm === 'HS512')) {
    return { valid: false, message: 'Select a supported algorithm.' } as const;
  }
  if (!Number.isInteger(length) || length < minimumBytes[algorithm] || length > 1024) {
    return { valid: false, message: `Enter a whole number from ${minimumBytes[algorithm]} to 1024 bytes.` } as const;
  }
  if (!(format === 'Base64' || format === 'Base64URL' || format === 'Hex')) {
    return { valid: false, message: 'Select a supported output encoding.' } as const;
  }
  return { valid: true, snapshot: { length, algorithm, format } } as const;
}

export function generateSecret(settings: Extract<ReturnType<typeof checkSettings>, { valid: true }>['snapshot']) {
  return encoders[settings.format](randomBytes(settings.length));
}
