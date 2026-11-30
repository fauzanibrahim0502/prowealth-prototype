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
  /** Valued at nominal (par), as the CPS shows it. */
  nominal: number
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11)

/**
 * Splits one Obligasi account into series that add up exactly to its balance.
 * Rp1 M and above is spread over two series (60/40), smaller balances sit in one series.
 */
export function bondsOf(a: Account): BondHolding[] {
  if (a.product !== "Obligasi" || a.balanceIDR <= 0) return []
  const start = seed(a.id) % BONDS.length
  if (a.balanceIDR < 1e9) return [{ bond: BONDS[start], nominal: a.balanceIDR }]
  const first = Math.round((a.balanceIDR * 0.6) / 1e6) * 1e6
  return [
    { bond: BONDS[start], nominal: first },
    { bond: BONDS[(start + 1) % BONDS.length], nominal: a.balanceIDR - first },
  ]
}
