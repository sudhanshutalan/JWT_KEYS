export const MAX_BYTES = 1024 * 1024;

export function checkByteLength(length: number): void {
  if (length > MAX_BYTES) throw new RangeError('Input exceeds the 1 MiB limit.');
}
