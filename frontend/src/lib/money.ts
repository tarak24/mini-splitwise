export function dollarsToCents(input: string): number {
  const cleaned = input.trim()
  if (!cleaned) return 0
  const n = Number(cleaned)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(n * 100)
}

export function centsToDollars(cents: number): string {
  const sign = cents < 0 ? "-" : ""
  const abs = Math.abs(cents)
  const dollars = (abs / 100).toFixed(2)
  return `${sign}$${dollars}`
}
