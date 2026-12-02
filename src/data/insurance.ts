import type { Account } from "./types"
import { isoIndex, toMonth } from "./months"

// Product names follow the ProWealth Bancassurance tab. Policy numbers and values are illustrative.

/** `buyMonth` is the policy start, the closest a policy has to a purchase month. */
export type Policy = { number: string; buyMonth: string } & (
  | { product: "Asuransi AURORA PLUS"; kind: "Unit link"; nav: number; investment: number }
  | { product: "Asuransi AMORA"; kind: "Tradisional"; cashValue: number }
)

export const policyValue = (p: Policy) => (p.kind === "Unit link" ? p.investment : p.cashValue)

// Otiv keeps the AMORA policy from the reference screenshot and adds a unit link.
const FIXED: Record<string, Policy[]> = {
  "0012345678-Bancassurance": [
    { number: "82454357", buyMonth: "Jun 2021", product: "Asuransi AURORA PLUS", kind: "Unit link", nav: 1_284.37, investment: 185_427_913 },
    { number: "82669108", buyMonth: "Feb 2019", product: "Asuransi AMORA", kind: "Tradisional", cashValue: 626_166_667 },
  ],
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17)

// Policies add up exactly to the account balance, so family totals do not change.
export function policiesOf(a: Account): Policy[] {
  if (a.product !== "Bancassurance" || a.balanceIDR <= 0) return []
  const fixed = FIXED[a.id]
  if (fixed) return fixed
  const n = seed(a.id)
  const number = (i: number) => String(82_000_000 + ((n + i * 314_159) % 1_000_000))
  const buyMonth = toMonth(isoIndex(a.openDate))
  if (a.balanceIDR < 5e8) return [{ number: number(0), buyMonth, product: "Asuransi AMORA", kind: "Tradisional", cashValue: a.balanceIDR }]
  // The unit link was a round 40% premium that moved with its fund, so its value is never round.
  const nav = 1_000 + (n % 600) + (n % 97) / 100
  const unitLink = Math.round(a.balanceIDR * 0.4 * (1 + ((n % 997) - 300) / 10_000))
  return [
    { number: number(0), buyMonth, product: "Asuransi AURORA PLUS", kind: "Unit link", nav, investment: unitLink },
    { number: number(1), buyMonth, product: "Asuransi AMORA", kind: "Tradisional", cashValue: a.balanceIDR - unitLink },
  ]
}
