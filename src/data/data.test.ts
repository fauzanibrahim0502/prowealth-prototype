import { describe, expect, it } from "vitest"
import { customers, familyLinks, TODAY } from "./customers"
import { holdingsOf } from "./funds"
import { bondsOf } from "./bonds"
import { stocksOf } from "./stocks"
import { policiesOf, policyValue } from "./insurance"
import { PERIODS, pickAnchor, profitability } from "@/lib/family"
import type { Account } from "./types"
import { isoIndex, MONTHS, NOW, toIndex } from "./months"

// Data integrity: every rule a banker would check, over every customer, account and holding.
// A data edit that breaks one of these rules fails the build, so the demo never shows a number that does not add up.

const accounts = customers.flatMap((c) => c.accounts)
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const years = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (365.25 * 86_400_000)
const monthIndex = toIndex
const isoMonthIndex = isoIndex

describe("customers and accounts", () => {
  it("has unique CIFs and unique account numbers", () => {
    expect(new Set(customers.map((c) => c.cif)).size).toBe(customers.length)
    // A joint account appears once per owner with the same id and number.
    const byId = new Map(accounts.map((a) => [a.id, a.number]))
    expect(new Set(byId.values()).size).toBe(byId.size)
  })
  it("has no negative balance, and a zero balance only on a closed account", () => {
    for (const c of customers)
      for (const a of c.accounts) {
        expect(a.balanceIDR).toBeGreaterThanOrEqual(0)
        if (a.balanceIDR === 0) expect(c.status).toBe("Rekening ditutup")
      }
  })
  it("opens every account after the owner is born and before today, and CPS dates are not in the future", () => {
    for (const c of customers) {
      expect(c.cpsAsOf <= TODAY).toBe(true)
      for (const a of c.accounts) {
        expect(a.openDate > c.birthDate, `${c.name} ${a.product}`).toBe(true)
        expect(a.openDate <= TODAY, `${c.name} ${a.product}`).toBe(true)
      }
    }
  })
  it("gives every NIK the owner's birth date, plus 40 on the day for women", () => {
    for (const c of customers) {
      const [y, m, d] = c.birthDate.split("-")
      const day = String(Number(d) + (c.gender === "P" ? 40 : 0)).padStart(2, "0")
      expect(c.nik.slice(6, 12), c.name).toBe(`${day}${m}${y.slice(2)}`)
      expect(c.nik).toMatch(/^\d{16}$/)
    }
  })
})

describe("family relations", () => {
  const anchorOf = (kk: string) => pickAnchor(customers.filter((c) => c.kk === kk))!
  const byCif = (cif: string) => customers.find((c) => c.cif === cif)!
  it("makes a child at least 15 years younger and a parent at least 15 years older than the UBO", () => {
    for (const link of familyLinks) {
      const anchor = anchorOf(link.kk)
      for (const m of link.members) {
        const gap = years(anchor.birthDate, byCif(m.cif).birthDate)
        if (m.relation === "Anak") expect(gap, byCif(m.cif).name).toBeGreaterThanOrEqual(15)
        if (m.relation === "Orang tua") expect(-gap, byCif(m.cif).name).toBeGreaterThanOrEqual(15)
        if (m.relation === "Pasangan") expect(Math.abs(gap), byCif(m.cif).name).toBeLessThan(15)
      }
    }
  })
})

describe("holdings behind every product row", () => {
  const withBalance = (pred: (a: Account) => boolean) => accounts.filter((a) => pred(a) && a.balanceIDR > 0)

  it("opens every reksadana, obligasi, stock and insurance balance to at least one holding", () => {
    for (const a of withBalance((a) => a.product.startsWith("RD "))) expect(holdingsOf(a).length, a.id).toBeGreaterThan(0)
    for (const a of withBalance((a) => a.product === "Obligasi")) expect(bondsOf(a).length, a.id).toBeGreaterThan(0)
    for (const a of withBalance((a) => a.product === "BRIDS - Stock")) expect(stocksOf(a).length, a.id).toBeGreaterThan(0)
    for (const a of withBalance((a) => a.product === "Bancassurance")) expect(policiesOf(a).length, a.id).toBeGreaterThan(0)
  })

  it("funds: values add up to the balance, units × NAB is the value, units × purchase NAB is the purchase amount", () => {
    for (const a of withBalance((a) => a.product.startsWith("RD "))) {
      const hs = holdingsOf(a)
      expect(sum(hs.map((h) => h.value))).toBe(a.balanceIDR)
      for (const h of hs) {
        expect(h.value).toBeGreaterThan(0)
        expect(h.units * h.fund.nav).toBeCloseTo(h.value, -1)
        expect(h.units * h.buyNav).toBeCloseTo(h.cost, -1)
      }
    }
  })

  it("bonds: face values add up to the balance, prices make the amounts, and dates run issue ≤ purchase ≤ today < maturity", () => {
    const now = isoMonthIndex(TODAY)
    for (const a of withBalance((a) => a.product === "Obligasi")) {
      const bs = bondsOf(a)
      expect(sum(bs.map((b) => b.nominal))).toBe(a.balanceIDR)
      for (const b of bs) {
        const tenor = Number(b.bond.series.match(/T(\d+)$/)![1])
        const issued = monthIndex(b.bond.maturity) - tenor * 12
        const bought = monthIndex(b.buyMonth)
        expect(bought, b.bond.series).toBeGreaterThanOrEqual(issued)
        expect(bought, b.bond.series).toBeLessThanOrEqual(now)
        expect(bought, `${a.id} bought before the account opened`).toBeGreaterThanOrEqual(isoMonthIndex(a.openDate))
        expect(monthIndex(b.bond.maturity)).toBeGreaterThan(now)
        expect(b.nominal % 1e6).toBe(0)
        expect(b.paid).toBe(Math.round((b.nominal * b.buyPrice) / 100))
        expect(b.ytmBuy).toBeGreaterThan(0)
        expect(b.ytmBuy).toBeLessThan(0.15)
        if (b.bond.tradable) {
          expect(b.marketPrice).not.toBeNull()
          expect(b.market).toBe(Math.round((b.nominal * b.marketPrice!) / 100))
          expect(b.ytmNow!).toBeGreaterThan(0)
          expect(b.ytmNow!).toBeLessThan(0.15)
        } else {
          // SBR and ST are bought at issue at par and cannot be sold, so they have no market price.
          expect([b.buyPrice, b.marketPrice, b.ytmNow, b.market]).toEqual([100, null, null, b.nominal])
          expect(bought).toBe(issued)
        }
      }
    }
  })

  it("stocks: whole lots, shares × price is the value, shares × average price is the cost, values add up to the balance", () => {
    for (const a of withBalance((a) => a.product === "BRIDS - Stock")) {
      const ss = stocksOf(a)
      expect(sum(ss.map((s) => s.value))).toBe(a.balanceIDR)
      for (const s of ss) {
        expect(Number.isInteger(s.lots) && s.lots > 0).toBe(true)
        expect(s.shares).toBe(s.lots * 100)
        expect(s.value).toBe(s.shares * s.stock.price)
        expect(s.cost).toBe(s.shares * s.avgPrice)
      }
    }
  })

  it("policies: every policy holds value, a unit link has a NAV, and values add up to the balance", () => {
    for (const a of withBalance((a) => a.product === "Bancassurance")) {
      const ps = policiesOf(a)
      expect(sum(ps.map(policyValue))).toBe(a.balanceIDR)
      for (const p of ps) {
        expect(policyValue(p), p.number).toBeGreaterThan(0)
        if (p.kind === "Unit link") expect(p.nav).toBeGreaterThan(0)
      }
    }
  })
})

describe("profitability for every customer and period", () => {
  it("keeps revenue = FBI + spread, CPA = revenue − cost, CIR in 0..100%, and MTD below YTD", () => {
    for (const c of customers) {
      for (const period of PERIODS) {
        const p = profitability(c, period)
        expect(p.revenue).toBe(p.fbi + p.spread)
        expect(p.cpa).toBe(p.revenue - p.cost)
        expect(p.cost).toBeGreaterThanOrEqual(0)
        expect(p.costs.every((x) => x.uses > 0 && x.amount > 0)).toBe(true)
        if (p.cir !== null) {
          expect(p.cir).toBeGreaterThanOrEqual(0)
          expect(p.cir).toBeLessThanOrEqual(1)
        }
        if (c.status !== "Aktif") expect(p.cost, `${c.name} is ${c.status}`).toBe(0)
      }
      expect(profitability(c, "MTD").revenue).toBeLessThanOrEqual(profitability(c, "YTD").revenue)
    }
  })
})

describe("purchase month of every holding", () => {
  // Every holding says when it was bought, in one "Feb 2026" format, after its account opened and not after today.
  const rows = accounts.filter((a) => a.balanceIDR > 0).flatMap((a) => [
    ...holdingsOf(a).map((h) => ({ a, what: h.fund.name, month: h.buyMonth })),
    ...bondsOf(a).map((b) => ({ a, what: b.bond.series, month: b.buyMonth })),
    ...stocksOf(a).map((s) => ({ a, what: s.stock.code, month: s.buyMonth })),
    ...policiesOf(a).map((p) => ({ a, what: p.number, month: p.buyMonth })),
  ])
  it("is a valid month between the account opening and today", () => {
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      expect(r.month, r.what).toMatch(new RegExp(`^(${MONTHS.join("|")}) \\d{4}$`))
      expect(toIndex(r.month), `${r.a.id} ${r.what}`).toBeGreaterThanOrEqual(isoIndex(r.a.openDate))
      expect(toIndex(r.month), `${r.a.id} ${r.what}`).toBeLessThanOrEqual(NOW)
    }
  })
})

describe("numbers look like a real statement", () => {
  // People choose round amounts: a fund purchase, a deposit placement, a bond face value.
  // Markets and interest make the rest uneven: market values, savings and current balances, fees.
  const live = accounts.filter((a) => a.balanceIDR > 0)
  it("keeps amounts that a customer chooses round to the juta", () => {
    for (const a of live.filter((a) => a.product.startsWith("RD "))) for (const h of holdingsOf(a)) expect(h.cost % 1e6, h.fund.name).toBe(0)
    for (const a of live.filter((a) => a.product === "Deposito" && !a.currency)) expect(a.balanceIDR % 1e6, a.id).toBe(0)
    for (const a of live.filter((a) => a.product === "Obligasi")) for (const b of bondsOf(a)) expect(b.nominal % 1e6, b.bond.series).toBe(0)
  })
  it("never shows a round market value, savings balance, current balance, unit link value or fee income", () => {
    const uneven = (v: number, what: string) => expect(v % 1e6, `${what} is a round Rp${v}`).not.toBe(0)
    for (const a of live.filter((a) => a.product === "Tabungan" || a.product === "Giro")) uneven(a.balanceIDR, a.id)
    for (const a of live.filter((a) => a.product.startsWith("RD "))) for (const h of holdingsOf(a)) uneven(h.value, h.fund.name)
    for (const a of live.filter((a) => a.product === "Bancassurance"))
      for (const p of policiesOf(a)) if (p.kind === "Unit link") uneven(p.investment, p.number)
    for (const c of customers.filter((c) => c.fbiYtd > 0)) uneven(c.fbiYtd, `${c.name} FBI`)
  })
})
