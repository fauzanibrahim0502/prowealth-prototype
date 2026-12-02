import type { Account, Product } from "./types"
import { isoIndex, NOW, toMonth } from "./months"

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
  /** "Feb 2026" style. */
  buyMonth: string
  /** Average purchase NAB per unit, and the purchase amount (units times that NAB). */
  buyNav: number
  cost: number
}

const round4 = (n: number) => Math.round(n * 1e4) / 1e4

/** Same account always gets the same funds. Pick a start fund from the account id. */
const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/**
 * Splits one mutual fund account into fund holdings. A customer buys in round amounts, so the purchase amount of each
 * fund is round (Rp1 M and above: 60/40 rounded to Rp10 jt). Units are that amount over the purchase NAB, and the market
 * value is the units at today's NAB, which is never round. The account balance is the sum of the market values.
 */
export function holdingsOf(a: Account): Holding[] {
  const list = FUNDS[a.product]
  const total = a.costIDR ?? a.balanceIDR
  if (!list?.length || total <= 0) return []
  const start = seed(a.id) % list.length
  const picks = total >= 1e9 && list.length > 1 ? [list[start], list[(start + 1) % list.length]] : [list[start]]
  const first = picks.length > 1 ? Math.round((total * 0.6) / 1e7) * 1e7 : total
  const costs = picks.length > 1 ? [first, total - first] : [first]
  return picks.map((fund, i) => {
    // Held 4 to 13 months, never since before the account opened. The gain is the 1-year return for that time.
    // Some equity funds sit at a loss.
    const s = seed(a.id + fund.name)
    const held = Math.min(4 + (s % 10), NOW - isoIndex(a.openDate))
    const gain = (fund.return1y * held) / 12 - (a.product === "RD Saham" && s % 3 === 0 ? 0.12 : 0)
    // NAB per unit and units are published to 4 decimals, so the market value comes out uneven, as on a real statement.
    const buyNav = round4(fund.nav / (1 + gain))
    const units = round4(costs[i] / buyNav)
    return { fund, buyMonth: toMonth(NOW - held), cost: costs[i], units, buyNav, value: Math.round(units * fund.nav) }
  })
}
