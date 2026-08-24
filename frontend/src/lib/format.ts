export function formatCurrency(value: number | null): string {
  if (value === null) return '협의'
  return `${value.toLocaleString()}원`
}
