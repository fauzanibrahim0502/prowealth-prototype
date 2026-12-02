import { describe, expect, it } from "vitest"
import { holdingsOf } from "@/data/funds"
import { bondsOf } from "@/data/bonds"
import { stocksOf } from "@/data/stocks"
import { policiesOf, policyValue } from "@/data/insurance"
import { customers, familyLinks } from "@/data/customers"
import { rp } from "@/lib/format"
import { buildFamily, findCustomer, isMinor, isStale, lookup, offers, PERIODS, PRODUCTS, profitability, simulateRefresh } from "./family"

const M = 1e9
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

describe("AC-05 consistency: family total = Σ members − joint duplicates = Σ products", () => {
  it.each([
    ["Family A", "0012345678", 45.3],
    ["Family F", "0023456701", 78.8],
    ["Family G", "0034567801", 44.5],
  ])("%s", (_, cif, expected) => {
    const f = buildFamily(cif)
    // The screen shows the total to one decimal in miliar. The parts must add up to the rupiah.
    expect(rp(f.total)).toBe(rp(expected * M))
    expect(f.total).toBe(f.sumOfMemberTotals - sum(f.jointDuplicates.map((d) => d.duplicateIDR)))
    expect(f.total).toBe(sum(PRODUCTS.map((p) => f.products[p])))
  })

  it("Family A member totals show as in the PRD", () => {
    expect(buildFamily("0012345678").members.map((m) => rp(m.total))).toEqual([38.4, 4.2, 0.6, 2.1].map((x) => rp(x * M)))
  })
})

describe("lookup (AC-04, AC-14, AC-22, EC-02, EC-26)", () => {
  it("finds Otiv as anchor", () =>
    expect(lookup("7371000000000001", "0012345678")).toEqual({ ok: true, anchorCif: "0012345678", searchedCif: "0012345678" }))
  it("unknown CIF", () => expect(lookup("7371000000000001", "0099999999")).toEqual({ ok: false, error: "not-found" }))
  it("wrong KK for a valid CIF", () => expect(lookup("7371000000000002", "0012345678")).toEqual({ ok: false, error: "kk-mismatch" }))
  it("KK without Private", () => expect(lookup("7371000000000009", "0056789006")).toEqual({ ok: false, error: "no-private" }))
  it("Yoga, empty KK", () => expect(lookup("7371000000000013", "0056789009")).toEqual({ ok: false, error: "kk-check" }))
  it("Zaki, conflicting KK", () => expect(lookup("7371000000000012", "0056789010")).toEqual({ ok: false, error: "kk-check" }))
  it("Rina with her old KK", () => expect(lookup("7371000000000010", "0056789008")).toEqual({ ok: false, error: "kk-mismatch" }))
})

describe("anchor rules (AC-13, D-03, D-04)", () => {
  it("Wati opens Budi's family", () =>
    expect(lookup("7371000000000006", "0023456702")).toEqual({ ok: true, anchorCif: "0023456701", searchedCif: "0023456702" }))
  it("Wati stays a Private member", () => {
    const wati = buildFamily("0023456701").members.find((m) => m.customer.name === "Wati Santoso")
    expect(wati?.customer.segment).toBe("Private")
    expect(wati?.relation).toBe("Pasangan")
  })
  it("tie on funds falls back to earlier account open date", () => {
    const a = findCustomer("0023456701")!
    const twin = { ...a, cif: "0023456799", accountOpenDate: "2001-01-01" }
    expect(lookup(a.kk!, a.cif, [...customers, twin])).toMatchObject({ anchorCif: "0023456799" })
  })
})

describe("joint account (AC-17)", () => {
  it("is in both CPS and deducted once", () => {
    const f = buildFamily("0023456701")
    expect(f.jointDuplicates).toHaveLength(1)
    expect(f.jointDuplicates[0].duplicateIDR).toBe(4 * M)
    expect(f.products.Deposito).toBe(40 * M)
    expect(f.sumOfMemberTotals - f.total).toBe(4 * M)
  })
})

describe("empty states (AC-15, AC-16)", () => {
  it("Anton alone", () => expect(buildFamily("0056789001").state).toBe("alone"))
  it("Lukas pending only", () => expect(buildFamily("0056789002")).toMatchObject({ state: "pending-only", pendingCount: 1 }))
  it("Maya no consent, only anchor shown", () => {
    const f = buildFamily("0056789004")
    expect(f.state).toBe("no-consent")
    expect(f.members).toHaveLength(1)
  })
  it("Family B hides the pending link", () => {
    const f = buildFamily("0045678901")
    expect(f.members).toHaveLength(10)
    expect(f.pendingCount).toBe(1)
    expect(f.members.some((m) => m.customer.name === "Felix Tan")).toBe(false)
  })
})

describe("statuses, minors, freshness (AC-18, AC-19, AC-21)", () => {
  const g = buildFamily("0034567801")
  it("deceased and closed members count but get no offers", () => {
    expect(g.members.map((m) => m.customer.status)).toEqual(["Aktif", "Dormant", "Meninggal", "Rekening ditutup"])
    const names = offers(g).map((o) => o.member.customer.name)
    expect(names).not.toContain("Pak Salim")
    expect(names).not.toContain("Tia Wijaya")
  })
  it("Dewi is a minor and needs a guardian", () => {
    expect(isMinor(findCustomer("0023456703")!)).toBe(true)
    expect(offers(buildFamily("0023456701")).find((o) => o.member.customer.name === "Dewi Santoso")?.needsGuardian).toBe(true)
  })
  it("Lies has stale CPS, Otiv does not", () => {
    expect(isStale(findCustomer("0045678906")!)).toBe(true)
    expect(isStale(findCustomer("0012345678")!)).toBe(false)
  })
  it("every link points to customers on the same KK", () => {
    for (const l of familyLinks) for (const m of l.members) expect(findCustomer(m.cif)?.kk).toBe(l.kk)
  })
})

describe("anchor recomputation (AC-25, EC-10)", () => {
  it("Wati becomes anchor and the family waits for her consent", () => {
    const { customers: cs, links } = simulateRefresh()
    expect(lookup("7371000000000006", "0023456701", cs)).toMatchObject({ anchorCif: "0023456702" })
    expect(buildFamily("0023456702", cs, links).state).toBe("no-consent")
  })
  it("other families keep their anchor and consent", () => {
    const { customers: cs, links } = simulateRefresh()
    expect(buildFamily("0012345678", cs, links).state).toBe("ok")
  })
})

describe("mutual fund drilldown", () => {
  it("fund holdings add up to every reksadana account balance", () => {
    for (const c of customers)
      for (const a of c.accounts.filter((a) => a.product.startsWith("RD ") && a.balanceIDR > 0)) {
        const h = holdingsOf(a)
        expect(h.length).toBeGreaterThan(0)
        expect(h.reduce((s, x) => s + x.value, 0)).toBe(a.balanceIDR)
      }
  })
  it("units times purchase NAB is the purchase amount", () => {
    for (const h of customers.flatMap((c) => c.accounts).flatMap(holdingsOf)) expect(h.units * h.buyNav).toBeCloseTo(h.cost, -1)
  })
  it("non-reksadana accounts have no holdings", () => {
    expect(customers.flatMap((c) => c.accounts).filter((a) => !a.product.startsWith("RD ")).every((a) => holdingsOf(a).length === 0)).toBe(true)
  })
})

describe("bond drilldown", () => {
  it("prices Otiv's bonds like the reference", () => {
    const [ori, sr] = bondsOf(findCustomer("0012345678")!.accounts.find((a) => a.product === "Obligasi")!)
    expect([ori.bond.series, ori.paid, ori.market]).toEqual(["ORI029T3", 3_500_000_000, 3_542_000_000])
    expect([sr.bond.series, sr.paid, sr.market]).toEqual(["SR024T5", 2_271_250_000, 2_308_050_000])
    expect(sr.ytmBuy).toBeCloseTo(0.062, 3)
  })
  it("non-tradeable series are bought at par and have no market price", () => {
    const all = customers.flatMap((c) => c.accounts).flatMap(bondsOf).filter((b) => !b.bond.tradable)
    expect(all.length).toBeGreaterThan(0)
    expect(all.every((b) => b.buyPrice === 100 && b.marketPrice === null && b.paid === b.nominal && b.market === b.nominal)).toBe(true)
  })
  it("bond series add up to every obligasi balance in whole juta", () => {
    for (const c of customers)
      for (const a of c.accounts.filter((a) => a.product === "Obligasi" && a.balanceIDR > 0)) {
        const b = bondsOf(a)
        expect(b.reduce((s, x) => s + x.nominal, 0)).toBe(a.balanceIDR)
        expect(b.every((x) => x.nominal % 1e6 === 0)).toBe(true)
      }
  })
  it("stocks and policies add up to every saham and bancassurance balance", () => {
    const accounts = customers.flatMap((c) => c.accounts)
    const stock = accounts.filter((a) => a.product === "BRIDS - Stock")
    const polis = accounts.filter((a) => a.product === "Bancassurance")
    expect(stock.length && polis.length).toBeTruthy()
    for (const a of stock) expect(sum(stocksOf(a).map((s) => s.value))).toBe(a.balanceIDR)
    for (const a of polis) expect(sum(policiesOf(a).map(policyValue))).toBe(a.balanceIDR)
  })
})

describe("specific relation labels", () => {
  it("names each role from gender and age", () => {
    const labels = Object.fromEntries(buildFamily("0045678901").members.map((m) => [m.customer.name, m.label]))
    expect(labels).toMatchObject({
      "Gunawan Halim": "UBO", "Melinda Halim": "Istri", "Kevin Halim": "Putra", "Clara Halim": "Putri",
      "Lies Halim": "Ibu", "Hartono Halim": "Adik", "Rudy Halim": "Kakak", "Nadia Putri": "Menantu",
    })
    expect(buildFamily("0034567801").members.find((m) => m.customer.name === "Pak Salim")?.label).toBe("Ayah")
  })
})

describe("customer profitability", () => {
  it("revenue = FBI + spread, CPA = revenue − cost, CIR = (revenue − CPA) / revenue", () => {
    for (const c of customers)
      for (const period of PERIODS) {
      const p = profitability(c, period)
      expect(p.revenue).toBe(p.fbi + p.spread)
      expect(p.cpa).toBe(p.revenue - p.cost)
      if (p.revenue) expect(p.cir).toBeCloseTo(p.cost / p.revenue, 10)
    }
  })
  it("YTD keeps the FBI on record, and MTD is less than YTD", () => {
    const otiv = findCustomer("0012345678")!
    expect(profitability(otiv).fbi).toBe(otiv.fbiYtd)
    expect(profitability(otiv, "MTD").revenue).toBeLessThan(profitability(otiv).revenue)
  })
  it("gives no services to Non LNP or closed customers", () => {
    expect(profitability(findCustomer("0012345680")!).cost).toBe(0)
    expect(customers.filter((c) => c.status === "Meninggal" || c.status === "Rekening ditutup").every((c) => profitability(c).cost === 0)).toBe(true)
  })
})
