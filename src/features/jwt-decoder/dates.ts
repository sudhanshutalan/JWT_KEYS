export function formatNumericDate(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Invalid NumericDate';
  const date = new Date(value * 1000);
  return Number.isNaN(date.getTime()) ? 'Unrepresentable NumericDate' : date.toISOString();
}
