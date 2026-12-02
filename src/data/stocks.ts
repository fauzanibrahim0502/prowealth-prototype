import type { Account } from "./types"

// Stocks held through BRI Danareksa Sekuritas (BRIDS). Tickers and names are real IDX listings, written as the
// ProWealth "BRIDS - Stock" table shows them. Prices and values are illustrative for the prototype.

export interface Stock {
  code: string
  name: string
  /** Market price per share in rupiah. */
  price: number
}

export const STOCKS: Stock[] = [
  { code: "ASII", name: "ASTRA INTERNATIONAL TBK", price: 5_750 },
  { code: "BBCA", name: "PT Bank Central Asia Tbk.", price: 6_000 },
  { code: "BRMS", name: "Bumi Resources Minerals Tbk", price: 324 },
  { code: "BUMI", name: "BUMI RESOURCES TBK", price: 141 },
  { code: "INCO", name: "Vale Indonesia Tbk", price: 3_500 },
]

export interface StockHolding {
  stock: Stock
  /** Market value in rupiah. */
  value: number
}

/** Otiv, the main demo customer, holds exactly the rows of the ProWealth reference. */
const FIXED: Record<string, number[]> = {
  "0012345678-BRIDS - Stock": [106_375_000, 261_000_000, 89_100_000, 60_630_000, 164_500_000],
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 13)

/** Splits one BRIDS - Stock account into stocks that add up exactly to its balance: the fixed rows, or three stocks at 50/30/20. */
export function stocksOf(a: Account): StockHolding[] {
  if (a.product !== "BRIDS - Stock" || a.balanceIDR <= 0) return []
  const fixed = FIXED[a.id]
  if (fixed) return fixed.map((value, i) => ({ stock: STOCKS[i], value }))
  const start = seed(a.id) % STOCKS.length
  const first = Math.round(a.balanceIDR * 0.5)
  const second = Math.round(a.balanceIDR * 0.3)
  return [first, second, a.balanceIDR - first - second].map((value, i) => ({ stock: STOCKS[(start + i) % STOCKS.length], value }))
}
