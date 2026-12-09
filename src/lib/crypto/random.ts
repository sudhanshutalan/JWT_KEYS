export function randomBytes(length: number): Uint8Array {
  if (!Number.isSafeInteger(length) || length < 1 || length > 1024) {
    throw new RangeError('Random byte length must be an integer from 1 to 1024.');
  }
  if (globalThis.isSecureContext !== true) {
    throw new Error('Secure context required.');
  }
  try {
    return globalThis.crypto.getRandomValues(new Uint8Array(length));
  } catch {
    throw new Error('Secure random generation unavailable.');
  }
}
