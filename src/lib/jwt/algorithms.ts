export const hmacAlgorithms = ['HS256', 'HS384', 'HS512'] as const;
export type HmacAlgorithm = typeof hmacAlgorithms[number];
export type VerificationAlgorithm = HmacAlgorithm | 'RS256';
export type KeyEncoding = 'utf8' | 'hex' | 'base64' | 'base64url';
export const minimumKeyBytes: Record<HmacAlgorithm, number> = { HS256: 32, HS384: 48, HS512: 64 };

export function isHmacAlgorithm(value: unknown): value is HmacAlgorithm {
  return value === 'HS256' || value === 'HS384' || value === 'HS512';
}

export function isVerificationAlgorithm(value: unknown): value is VerificationAlgorithm {
  return isHmacAlgorithm(value) || value === 'RS256';
}
