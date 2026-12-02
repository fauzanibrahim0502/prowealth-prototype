import type { Account } from "./types"
import { isoIndex, toMonth } from "./months"

// Bancassurance policies sold through BRI. Product names follow the ProWealth Bancassurance tab.
// AURORA PLUS is shown as a unit link (units at a NAV), AMORA as a traditional policy with a cash value.
// Policy numbers and values are illustrative for the prototype.

/** `buyMonth` is the month the policy started, "Feb 2026" style. */
export type Policy = { number: string; buyMonth: string } & (
  | { product: "Asuransi AURORA PLUS"; kind: "Unit link"; nav: number; investment: number }
  | { product: "Asuransi AMORA"; kind: "Tradisional"; cashValue: number }
)

export const policyValue = (p: Policy) => (p.kind === "Unit link" ? p.investment : p.cashValue)

/** Otiv, the main demo customer, keeps the AMORA policy of the reference and adds a unit link. */
const FIXED: Record<string, Policy[]> = {
  "0012345678-Bancassurance": [
    { number: "82454357", buyMonth: "Jun 2021", product: "Asuransi AURORA PLUS", kind: "Unit link", nav: 1_284.37, investment: 185_427_913 },
    { number: "82669108", buyMonth: "Feb 2019", product: "Asuransi AMORA", kind: "Tradisional", cashValue: 626_166_667 },
  ],
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17)

/**
 * Splits one Bancassurance account into policies that add up exactly to its balance: the fixed rows, or a unit link
 * (40%) and a traditional policy (60%) from Rp500 jt. Smaller balances are one traditional policy.
 */
export function policiesOf(a: Account): Policy[] {
  if (a.product !== "Bancassurance" || a.balanceIDR <= 0) return []
  const fixed = FIXED[a.id]
  if (fixed) return fixed
  const n = seed(a.id)
  const number = (i: number) => String(82_000_000 + ((n + i * 314_159) % 1_000_000))
  // A generated policy starts in the month the account opened.
  const buyMonth = toMonth(isoIndex(a.openDate))
  if (a.balanceIDR < 5e8) return [{ number: number(0), buyMonth, product: "Asuransi AMORA", kind: "Tradisional", cashValue: a.balanceIDR }]
  // The unit link was bought for a round premium (40%) and has moved with its fund since, so its value is never round.
  // The traditional policy holds the rest.
  const nav = 1_000 + (n % 600) + (n % 97) / 100
  const unitLink = Math.round(a.balanceIDR * 0.4 * (1 + ((n % 997) - 300) / 10_000))
  return [
    { number: number(0), buyMonth, product: "Asuransi AURORA PLUS", kind: "Unit link", nav, investment: unitLink },
    { number: number(1), buyMonth, product: "Asuransi AMORA", kind: "Tradisional", cashValue: a.balanceIDR - unitLink },
  ]
}
