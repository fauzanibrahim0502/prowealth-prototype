import type { Account, Product } from "./types"
import { isoIndex, NOW, toMonth } from "./months"

// Real BRI fund names and managers, researched 30 Nov 2026. NAB and returns are illustrative.

export interface Fund {
  name: string
  manager: string
  nav: number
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
  value: number
  units: number
  buyMonth: string
  buyNav: number
  cost: number
}

const round4 = (n: number) => Math.round(n * 1e4) / 1e4

// Seeded by account id, so the same account always shows the same funds.
const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

// Customers buy round amounts, so the cost is round and the market value at today's NAB is not.
export function holdingsOf(a: Account): Holding[] {
  const list = FUNDS[a.product]
  const total = a.costIDR ?? a.balanceIDR
  if (!list?.length || total <= 0) return []
  const start = seed(a.id) % list.length
  const picks = total >= 1e9 && list.length > 1 ? [list[start], list[(start + 1) % list.length]] : [list[start]]
  const first = picks.length > 1 ? Math.round((total * 0.6) / 1e7) * 1e7 : total
  const costs = picks.length > 1 ? [first, total - first] : [first]
  return picks.map((fund, i) => {
    // Some equity funds sit at a loss, so the demo also shows a negative return.
    const s = seed(a.id + fund.name)
    const held = Math.min(4 + (s % 10), NOW - isoIndex(a.openDate))
    const gain = (fund.return1y * held) / 12 - (a.product === "RD Saham" && s % 3 === 0 ? 0.12 : 0)
    // NAB and units are published to 4 decimals, so market values come out uneven like a real statement.
    const buyNav = round4(fund.nav / (1 + gain))
    const units = round4(costs[i] / buyNav)
    return { fund, buyMonth: toMonth(NOW - held), cost: costs[i], units, buyNav, value: Math.round(units * fund.nav) }
  })
}
