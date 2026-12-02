import type { Account } from "./types"

// Retail government bond (SBN ritel) series issued in 2026 and distributed by BRI through BRImo, SBN Online
// and branches (researched 30 Nov 2026: OCBC 2026 SBN schedule, Kontan on BRI ORI030 and SBR015,
// Bareksa on ST016, SR024, SR025). Coupons are the official ones. Maturity months are taken from the
// settlement month plus tenor and are approximate. Holdings and nominal amounts are illustrative.

export interface Bond {
  series: string
  /** ORI and SR trade on the secondary market. SBR and ST do not. */
  tradable: boolean
  coupon: number
  /** "Mei 2030" style, approximate except where the source gives the date. */
  maturity: string
}

export const BONDS: Bond[] = [
  { series: "ORI029T3", tradable: true, coupon: 0.0545, maturity: "Feb 2029" },
  { series: "SR024T5", tradable: true, coupon: 0.059, maturity: "Apr 2031" },
  { series: "ST016T4", tradable: false, coupon: 0.0625, maturity: "Mei 2030" },
  { series: "ORI030T6", tradable: true, coupon: 0.07, maturity: "Agu 2032" },
  { series: "SR025T3", tradable: true, coupon: 0.068, maturity: "Sep 2029" },
  { series: "SBR015T2", tradable: false, coupon: 0.0675, maturity: "Okt 2028" },
]

export interface BondHolding {
  bond: Bond
  /** Face value. The CPS balance carries the face value, so the series add up to it. */
  nominal: number
  /** "Jun 2026" style. */
  buyMonth: string
  /** Prices in % of face value. Par = 100, premium above, discount below. */
  buyPrice: number
  marketPrice: number
  /** Face value × price. */
  paid: number
  market: number
  ytmBuy: number
  ytmNow: number
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
/** Months since year 0, so month arithmetic is plain subtraction. */
const toIndex = (m: string) => {
  const [mon, year] = m.split(" ")
  return Number(year) * 12 + MONTHS.indexOf(mon)
}
const toMonth = (i: number) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`
const NOW = toIndex("Nov 2026")

/** Approximate yield to maturity in a year fraction: (coupon + pull to par per year) / average of price and par. */
const ytm = (coupon: number, price: number, years: number) => (coupon * 100 + (100 - price) / years) / ((100 + price) / 2)

/** Otiv, the main demo customer, matches the reference rows: one series at issue, one bought later below par. */
const FIXED: Record<string, { buyMonth: string; buyPrice: number; marketPrice: number }> = {
  "0012345678-Obligasi:ORI029T3": { buyMonth: "Feb 2026", buyPrice: 100, marketPrice: 101.2 },
  "0012345678-Obligasi:SR024T5": { buyMonth: "Jun 2026", buyPrice: 98.75, marketPrice: 100.35 },
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11)

/**
 * Prices one holding. SBR and ST do not trade, so they stay at par from issue to today.
 * ORI and SR are bought at issue at par, or later on the secondary market, and are marked to an illustrative market price.
 */
function price(a: Account, bond: Bond, nominal: number): BondHolding {
  const issued = toIndex(bond.maturity) - Number(bond.series.match(/T(\d+)$/)![1]) * 12
  const s = seed(`${a.id}:${bond.series}`)
  const later = bond.tradable && s % 2 === 1
  const fixed = FIXED[`${a.id}:${bond.series}`]
  const buyMonth = fixed?.buyMonth ?? toMonth(later ? Math.min(issued + 1 + (s % 4), NOW) : issued)
  const buyPrice = fixed?.buyPrice ?? (later ? [98.75, 99.5, 100.6][s % 3] : 100)
  const marketPrice = fixed?.marketPrice ?? (bond.tradable ? [101.2, 100.35, 99.6, 102.05][s % 4] : 100)
  const end = toIndex(bond.maturity)
  return {
    bond, nominal, buyMonth, buyPrice, marketPrice,
    paid: Math.round((nominal * buyPrice) / 100),
    market: Math.round((nominal * marketPrice) / 100),
    ytmBuy: ytm(bond.coupon, buyPrice, (end - toIndex(buyMonth)) / 12),
    ytmNow: ytm(bond.coupon, marketPrice, (end - NOW) / 12),
  }
}

/**
 * Splits one Obligasi account into series whose face values add up exactly to its balance.
 * Rp1 M and above is spread over two series, about 60/40 rounded to Rp100 jt. Smaller balances sit in one series.
 */
export function bondsOf(a: Account): BondHolding[] {
  if (a.product !== "Obligasi" || a.balanceIDR <= 0) return []
  const start = seed(a.id) % BONDS.length
  if (a.balanceIDR < 1e9) return [price(a, BONDS[start], a.balanceIDR)]
  const first = Math.round((a.balanceIDR * 0.6) / 1e8) * 1e8
  return [price(a, BONDS[start], first), price(a, BONDS[(start + 1) % BONDS.length], a.balanceIDR - first)]
}
