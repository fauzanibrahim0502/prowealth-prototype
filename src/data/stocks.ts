import type { Account } from "./types"

// Real IDX tickers, named as the ProWealth "BRIDS - Stock" table shows them. Prices are illustrative.

export interface Stock {
  code: string
  name: string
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
  lots: number
  shares: number
  /** The first purchase, because avgPrice also averages later buys. */
  buyMonth: string
  avgPrice: number
  cost: number
  value: number
}

const LOT = 100

// Shares at market price must equal the balance in customers.ts. Otiv matches the reference image.
const HOLDINGS: Record<string, [string, number, number, string][]> = {
  "0012345678-BRIDS - Stock": [
    ["ASII", 185, 5_200, "Mar 2024"], ["BBCA", 435, 7_600, "Jan 2025"], ["BRMS", 2_750, 410, "Agu 2025"],
    ["BUMI", 4_300, 118, "Okt 2025"], ["INCO", 470, 3_900, "Mei 2024"],
  ],
  "0012345681-BRIDS - Stock": [["BBCA", 300, 6_400, "Jun 2025"], ["ASII", 200, 5_100, "Sep 2025"]],
  "0056789001-BRIDS - Stock": [["BBCA", 1_500, 6_900, "Feb 2025"], ["ASII", 1_000, 5_300, "Jul 2024"], ["INCO", 1_500, 3_650, "Nov 2024"]],
}

export function stocksOf(a: Account): StockHolding[] {
  if (a.product !== "BRIDS - Stock" || a.balanceIDR <= 0) return []
  return (HOLDINGS[a.id] ?? []).map(([code, lots, avgPrice, buyMonth]) => {
    const stock = STOCKS.find((s) => s.code === code)!
    const shares = lots * LOT
    return { stock, lots, shares, buyMonth, avgPrice, cost: shares * avgPrice, value: shares * stock.price }
  })
}
