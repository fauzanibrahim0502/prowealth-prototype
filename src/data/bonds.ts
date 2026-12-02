import type { Account } from "./types"
import { NOW, toIndex, toMonth } from "./months"

// Real 2026 SBN ritel coupons, researched 30 Nov 2026. Maturities approximate, holdings illustrative.

export interface Bond {
  series: string
  /** ORI and SR can be sold before maturity. SBR and ST cannot. */
  tradable: boolean
  coupon: number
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
  /** Face value, because the CPS balance carries face value and the series must add up to it. */
  nominal: number
  buyMonth: string
  /** Percent of face value, the way SBN prices are quoted. */
  buyPrice: number
  /** Null for SBR and ST: not tradable, so no market price, current yield or PNL. */
  marketPrice: number | null
  paid: number
  /** A non-tradable series is worth its face value, because that is what it pays back. */
  market: number
  ytmBuy: number
  ytmNow: number | null
}

// The standard YTM approximation, close enough for display without an iterative solve.
const ytm = (coupon: number, price: number, years: number) => (coupon * 100 + (100 - price) / years) / ((100 + price) / 2)

// Otiv matches the reference screenshot: one series at issue, one bought later below par.
const FIXED: Record<string, { buyMonth: string; buyPrice: number; marketPrice: number }> = {
  "0012345678-Obligasi:ORI029T3": { buyMonth: "Feb 2026", buyPrice: 100, marketPrice: 101.2 },
  "0012345678-Obligasi:SR024T5": { buyMonth: "Jun 2026", buyPrice: 98.75, marketPrice: 100.35 },
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11)

function price(a: Account, bond: Bond, nominal: number): BondHolding {
  const issued = toIndex(bond.maturity) - Number(bond.series.match(/T(\d+)$/)![1]) * 12
  const s = seed(`${a.id}:${bond.series}`)
  const later = bond.tradable && s % 2 === 1
  const fixed = FIXED[`${a.id}:${bond.series}`]
  const buyMonth = fixed?.buyMonth ?? toMonth(later ? Math.min(issued + 1 + (s % 4), NOW) : issued)
  const buyPrice = fixed?.buyPrice ?? (later ? [98.75, 99.5, 100.6][s % 3] : 100)
  const marketPrice = fixed?.marketPrice ?? (bond.tradable ? [101.2, 100.35, 99.6, 102.05][s % 4] : null)
  const end = toIndex(bond.maturity)
  return {
    bond, nominal, buyMonth, buyPrice, marketPrice,
    paid: Math.round((nominal * buyPrice) / 100),
    market: marketPrice === null ? nominal : Math.round((nominal * marketPrice) / 100),
    ytmBuy: ytm(bond.coupon, buyPrice, (end - toIndex(buyMonth)) / 12),
    ytmNow: marketPrice === null ? null : ytm(bond.coupon, marketPrice, (end - NOW) / 12),
  }
}

// Splits round to Rp100 jt because people buy bonds in round amounts.
export function bondsOf(a: Account): BondHolding[] {
  if (a.product !== "Obligasi" || a.balanceIDR <= 0) return []
  const start = seed(a.id) % BONDS.length
  if (a.balanceIDR < 1e9) return [price(a, BONDS[start], a.balanceIDR)]
  const first = Math.round((a.balanceIDR * 0.6) / 1e8) * 1e8
  return [price(a, BONDS[start], first), price(a, BONDS[(start + 1) % BONDS.length], a.balanceIDR - first)]
}
