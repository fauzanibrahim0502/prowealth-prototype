import type { Account } from "./types"

// Bancassurance policies sold through BRI. Product names follow the ProWealth Bancassurance tab.
// Policy numbers and values are illustrative for the prototype.

export interface Policy {
  number: string
  product: "Asuransi AURORA PLUS" | "Asuransi AMORA"
  nav: number
  investment: number
  cashValue: number
}

/** Otiv, the main demo customer, holds exactly the rows of the ProWealth reference. */
const FIXED: Record<string, Policy[]> = {
  "0012345678-Bancassurance": [
    { number: "82454357", product: "Asuransi AURORA PLUS", nav: 0, investment: 0, cashValue: 0 },
    { number: "82669108", product: "Asuransi AMORA", nav: 0, investment: 0, cashValue: 626_166_667 },
  ],
}

const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17)

/**
 * Splits one Bancassurance account into policies that add up exactly to its balance: the fixed rows, or an
 * AURORA PLUS policy with no value and an AMORA policy that holds the whole balance as cash value, like the reference.
 */
export function policiesOf(a: Account): Policy[] {
  if (a.product !== "Bancassurance" || a.balanceIDR <= 0) return []
  const fixed = FIXED[a.id]
  if (fixed) return fixed
  const n = seed(a.id)
  const number = (i: number) => String(82_000_000 + ((n + i * 314_159) % 1_000_000))
  return [
    { number: number(0), product: "Asuransi AURORA PLUS", nav: 0, investment: 0, cashValue: 0 },
    { number: number(1), product: "Asuransi AMORA", nav: 0, investment: 0, cashValue: a.balanceIDR },
  ]
}
