import type { Account, Product } from "./types"

// Real fund names and investment managers distributed through BRI (researched 30 Nov 2026):
// - BRI-MI funds, renamed from Danareksa in 2024 (bareksa.com, BRI-MI fund list and rename notice)
// - Eastspring funds added to BRI Wealth Management in Oct 2026 (bcasekuritas.co.id news)
// - Syailendra sharia funds on BRImo and BRI branches, May 2026 (investortrust.id)
// NAB per unit, returns and holdings are illustrative for the prototype, not market data.

export interface Fund {
  name: string
  manager: string
  /** Illustrative NAB per unit in rupiah. */
  nav: number
  /** Illustrative 1-year return. */
  return1y: number
}

export const FUNDS: Partial<Record<Product, Fund[]>> = {
  "RD Pasar Uang": [
    { name: "BRI Seruni Pasar Uang III", manager: "BRI Manajemen Investasi", nav: 1922.47, return1y: 0.046 },
    { name: "BRI Gebyar Dana Likuid II", manager: "BRI Manajemen Investasi", nav: 2366.35, return1y: 0.043 },
    { name: "Syailendra Sharia Money Market Fund", manager: "Syailendra Capital", nav: 1318.2, return1y: 0.0499 },
  ],
  "RD Pendapatan Tetap": [
    { name: "BRI Melati Pendapatan Utama", manager: "BRI Manajemen Investasi", nav: 1702.9, return1y: 0.061 },
    { name: "Eastspring IDR Fixed Income Fund Kelas A", manager: "Eastspring Investments Indonesia", nav: 1451.12, return1y: 0.065 },
    { name: "Syailendra Sharia Fixed Income Fund", manager: "Syailendra Capital", nav: 1287.64, return1y: 0.0758 },
  ],
  "RD Campuran": [
    { name: "BRI Anggrek Fleksibel", manager: "BRI Manajemen Investasi", nav: 3613.53, return1y: 0.052 },
  ],
  "RD Saham": [
    { name: "BRI Mawar", manager: "BRI Manajemen Investasi", nav: 5961.19, return1y: 0.081 },
    { name: "BRI Mawar Konsumer 10 Kelas A", manager: "BRI Manajemen Investasi", nav: 1184.3, return1y: 0.067 },
    { name: "Eastspring IDX ESG Leader Plus Kelas A", manager: "Eastspring Investments Indonesia", nav: 1062.75, return1y: 0.092 },
  ],
}

export interface Holding {
  fund: Fund
  /** Market value at the latest NAB. */
  value: number
  units: number
  /** Average purchase NAB per unit, and the purchase amount (units times that NAB). */
  buyNav: number
  cost: number
}

/** Same account always gets the same funds. Pick a start fund from the account id. */
const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/**
 * Splits one mutual fund account into fund holdings that add up exactly to its balance.
 * Rp1 M and above is spread over two funds (60/40), smaller balances sit in one fund.
 */
export function holdingsOf(a: Account): Holding[] {
  const list = FUNDS[a.product]
  if (!list?.length || a.balanceIDR <= 0) return []
  const start = seed(a.id) % list.length
  const picks = a.balanceIDR >= 1e9 && list.length > 1 ? [list[start], list[(start + 1) % list.length]] : [list[start]]
  const first = picks.length > 1 ? Math.round(a.balanceIDR * 0.6) : a.balanceIDR
  const values = picks.length > 1 ? [first, a.balanceIDR - first] : [first]
  return picks.map((fund, i) => {
    const value = values[i]
    // Gain since purchase: part of a 1-year return, for a holding of 4 to 13 months. Some equity funds sit at a loss.
    const s = seed(a.id + fund.name)
    const gain = fund.return1y * (0.3 + (s % 10) / 10) - (a.product === "RD Saham" && s % 3 === 0 ? 0.12 : 0)
    return { fund, value, units: value / fund.nav, buyNav: fund.nav / (1 + gain), cost: Math.round(value / (1 + gain)) }
  })
}
