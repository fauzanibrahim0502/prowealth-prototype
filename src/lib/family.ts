import { customers as allCustomers, familyLinks as allLinks, TODAY } from "@/data/customers"
import type { Account, Customer, FamilyLink, Product, Relation } from "@/data/types"

export const PRODUCTS: Product[] = [
  "Tabungan", "Giro", "Deposito", "RD Pasar Uang", "RD Pendapatan Tetap", "RD Campuran", "RD Saham", "Obligasi", "BRIDS - Stock", "Bancassurance",
]
export const PRODUCT_GROUPS = ["Tabungan", "Giro", "Deposito", "Reksadana", "Obligasi", "BRIDS - Stock", "Bancassurance"] as const
export type ProductGroup = (typeof PRODUCT_GROUPS)[number]
export const groupOf = (p: Product): ProductGroup => (p.startsWith("RD ") ? "Reksadana" : (p as ProductGroup))

const DAY = 86_400_000
const STALE_DAYS = 3

export const totalOf = (c: Customer) => c.accounts.reduce((s, a) => s + a.balanceIDR, 0)
export const byProduct = (accounts: Account[]) => {
  const out = Object.fromEntries(PRODUCTS.map((p) => [p, 0])) as Record<Product, number>
  for (const a of accounts) out[a.product] += a.balanceIDR
  return out
}
export const cpsSummary = (c: Customer) => {
  const p = byProduct(c.accounts)
  const dpk = p.Tabungan + p.Giro + p.Deposito
  return { products: p, total: totalOf(c), dpk, investasi: totalOf(c) - dpk, fbiYtd: c.fbiYtd }
}

// Illustrative yearly liability spread per funding product: the margin BRI earns on the customer's funds.
const SPREAD: Partial<Record<Product, number>> = { Tabungan: 0.02, Giro: 0.025, Deposito: 0.006 }
// Illustrative unit costs and year-to-date uses of the services BRI gives to a priority customer.
const PERKS = [
  { item: "Golden Bird", unit: 450_000, uses: { Private: 12, Prioritas: 4 } },
  { item: "Airport lounge", unit: 350_000, uses: { Private: 18, Prioritas: 6 } },
  { item: "Event dan hadiah", unit: 2_500_000, uses: { Private: 6, Prioritas: 1 } },
] as const

export const PERIODS = ["MTD", "YTD"] as const
export type Period = (typeof PERIODS)[number]

/**
 * Customer profitability for a period: this month (MTD) or this year (YTD).
 * Revenue = fee based income + liability spread. Cost = services BRI gives the customer.
 * CPA (customer profitability analysis) = revenue − cost. CIR = (revenue − CPA) / revenue, which is cost / revenue.
 *
 * The data holds year-to-date figures only, so each figure is a monthly rate times the months in the period.
 */
export function profitability(c: Customer, period: Period = "YTD", today = TODAY) {
  const ytdMonths = new Date(today).getMonth() + 1
  const months = period === "MTD" ? 1 : ytdMonths
  const scale = months / ytdMonths
  const fbi = Math.round(c.fbiYtd * scale)
  const spread = Math.round((c.accounts.reduce((s, a) => s + a.balanceIDR * (SPREAD[a.product] ?? 0), 0) * months) / 12)
  const revenue = fbi + spread
  // Only an active customer uses services. Dormant, closed and deceased customers cost nothing. Uses vary a little per customer, from the CIF.
  const served = c.status === "Aktif"
  const costs = PERKS.flatMap((p) => {
    const base = c.segment === "Non LNP" || !served ? 0 : p.uses[c.segment]
    const uses = Math.round((base && Math.max(1, base + (Number(c.cif.slice(-2)) % 5) - 2)) * scale)
    return uses ? [{ item: p.item, uses, amount: uses * p.unit }] : []
  })
  const cost = costs.reduce((s, x) => s + x.amount, 0)
  const cpa = revenue - cost
  return { fbi, spread, revenue, costs, cost, cpa, cir: revenue ? (revenue - cpa) / revenue : null }
}

export function isMinor(c: Customer, today = TODAY) {
  const b = new Date(c.birthDate)
  const t = new Date(today)
  const age = t.getFullYear() - b.getFullYear() - (t < new Date(t.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0)
  return age < 18
}
export const isStale = (c: Customer, today = TODAY) =>
  (new Date(today).getTime() - new Date(c.cpsAsOf).getTime()) / DAY > STALE_DAYS

/** D-03: largest total funds among Private customers, then earlier account open date, then lower CIF. */
export function pickAnchor(inKK: Customer[]): Customer | undefined {
  return inKK
    .filter((c) => c.segment === "Private")
    .sort((a, b) => totalOf(b) - totalOf(a) || a.accountOpenDate.localeCompare(b.accountOpenDate) || a.cif.localeCompare(b.cif))[0]
}

export type LookupResult =
  | { ok: true; anchorCif: string; searchedCif: string }
  | { ok: false; error: "not-found" | "kk-mismatch" | "kk-check" | "no-private" }

export const LOOKUP_MESSAGES: Record<Extract<LookupResult, { ok: false }>["error"], string> = {
  "not-found": "Nasabah tidak ditemukan. Mohon periksa kembali CIF yang dimasukkan.",
  "kk-mismatch": "Nomor KK tidak sesuai dengan CIF nasabah.",
  "kk-check": "Data KK perlu dicek. Data ini telah masuk daftar perbaikan Tim Data WMG.",
  "no-private": "Keluarga ini belum memiliki nasabah Private.",
}

export function lookup(kk: string, cif: string, customers = allCustomers): LookupResult {
  const c = customers.find((x) => x.cif === cif)
  if (!c) return { ok: false, error: "not-found" }
  if (c.kkQuality !== "OK" || !c.kk) return { ok: false, error: "kk-check" }
  if (c.kk !== kk) return { ok: false, error: "kk-mismatch" }
  const anchor = pickAnchor(customers.filter((x) => x.kk === kk && x.kkQuality === "OK"))
  if (!anchor) return { ok: false, error: "no-private" }
  return { ok: true, anchorCif: anchor.cif, searchedCif: cif }
}

export interface Member {
  customer: Customer
  relation: Relation | "Anchor"
  /** Specific label shown to the PB: UBO, Suami, Istri, Putra, Putri, Ayah, Ibu, Kakak, Adik, or a named relation. */
  label: string
  total: number
}

/** Turns the verified relation group into the specific family role, using gender and age against the UBO. */
export function relationName(relation: Relation, c: Customer, ubo: Customer, detail?: string): string {
  const g = c.gender
  switch (relation) {
    case "Pasangan": return g === "L" ? "Suami" : g === "P" ? "Istri" : "Pasangan"
    case "Anak": return g === "L" ? "Putra" : g === "P" ? "Putri" : "Anak"
    case "Orang tua": return g === "L" ? "Ayah" : g === "P" ? "Ibu" : "Orang tua"
    case "Saudara": return c.birthDate < ubo.birthDate ? "Kakak" : "Adik"
    case "Lainnya": return detail ?? "Keluarga lain"
  }
}

export type FamilyState = "ok" | "alone" | "pending-only" | "no-consent"

export interface Family {
  kk: string
  link: FamilyLink
  anchor: Customer
  /** Anchor first, then verified members. Empty-state families hold only the anchor. */
  members: Member[]
  pendingCount: number
  state: FamilyState
  /** Joint accounts held by two or more shown members, counted once in the total. */
  jointDuplicates: { account: Account; owners: string[]; duplicateIDR: number }[]
  products: Record<Product, number>
  total: number
  sumOfMemberTotals: number
  fbiYtd: number
}

export function buildFamily(anchorCif: string, customers = allCustomers, links = allLinks): Family {
  const anchor = customers.find((c) => c.cif === anchorCif)
  if (!anchor?.kk) throw new Error(`Unknown anchor ${anchorCif}`)
  const link = links.find((l) => l.kk === anchor.kk) ?? {
    kk: anchor.kk, refreshedAt: anchor.cpsAsOf, consent: { status: "Ada" as const }, members: [],
  }
  const verified = link.members.filter((m) => m.status === "Terverifikasi")
  const pendingCount = link.members.length - verified.length

  const state: FamilyState =
    link.consent.status !== "Ada" ? "no-consent" : verified.length ? "ok" : pendingCount ? "pending-only" : "alone"

  const members: Member[] = [{ customer: anchor, relation: "Anchor", label: "UBO", total: totalOf(anchor) }]
  if (state === "ok") {
    for (const m of verified) {
      const c = customers.find((x) => x.cif === m.cif)
      // D-01: only the anchor's KK. A member who moved KK is no longer shown.
      if (c && c.kk === anchor.kk) members.push({ customer: c, relation: m.relation, label: relationName(m.relation, c, anchor, m.detail), total: totalOf(c) })
    }
  }

  // D-09: a joint account sits in each owner's CPS, but the family counts it once.
  const seen = new Map<string, { account: Account; owners: string[] }>()
  for (const m of members)
    for (const a of m.customer.accounts.filter((a) => a.jointWithCifs?.length)) {
      const e = seen.get(a.id) ?? { account: a, owners: [] }
      e.owners.push(m.customer.name)
      seen.set(a.id, e)
    }
  const jointDuplicates = [...seen.values()]
    .filter((e) => e.owners.length > 1)
    .map((e) => ({ ...e, duplicateIDR: e.account.balanceIDR * (e.owners.length - 1) }))

  const products = byProduct(members.flatMap((m) => m.customer.accounts))
  for (const d of jointDuplicates) products[d.account.product] -= d.duplicateIDR
  const sumOfMemberTotals = members.reduce((s, m) => s + m.total, 0)
  const total = sumOfMemberTotals - jointDuplicates.reduce((s, d) => s + d.duplicateIDR, 0)

  return {
    kk: anchor.kk, link, anchor, members, pendingCount, state, jointDuplicates, products, total, sumOfMemberTotals,
    fbiYtd: members.reduce((s, m) => s + m.customer.fbiYtd, 0),
  }
}

/** Investment products only. Funding products (Tabungan, Giro, Deposito) are not offered here. */
export const INVESTMENT_PRODUCTS = PRODUCTS.filter((p) => p.startsWith("RD ") || p === "Obligasi")

/** FR-45: investment products each member does not hold yet. Deceased and closed members get no offers. */
export function offers(f: Family) {
  return f.members
    .filter((m) => m.customer.status !== "Meninggal" && m.customer.status !== "Rekening ditutup")
    .map((m) => {
      const held = new Set(m.customer.accounts.filter((a) => a.balanceIDR > 0).map((a) => a.product))
      return { member: m, missing: INVESTMENT_PRODUCTS.filter((p) => !held.has(p)), needsGuardian: isMinor(m.customer) }
    })
    .filter((o) => o.missing.length)
}

export const findCustomer = (cif: string, customers = allCustomers) => customers.find((c) => c.cif === cif)

/**
 * FR-57 / AC-25, dev only: a Family Link refresh where Wati's new deposito makes her the largest Private in KK F.
 * The anchor is recomputed (D-15), and consent stays with the old anchor, so the family shows empty state C (EC-10).
 */
export function simulateRefresh(customers = allCustomers, links = allLinks) {
  const WATI = "0023456702"
  const next = customers.map((c) =>
    c.cif === WATI
      ? { ...c, accounts: [...c.accounts, { id: `${WATI}-sim`, product: "Deposito" as const, number: "0234-01-009001-30-1", balanceIDR: 25e9, openDate: "2026-11-28" }] }
      : c,
  )
  const nextLinks = links.map((l) => {
    const before = pickAnchor(customers.filter((c) => c.kk === l.kk))
    const after = pickAnchor(next.filter((c) => c.kk === l.kk))
    return before?.cif !== after?.cif ? { ...l, consent: { status: "Belum ada" as const } } : l
  })
  return { customers: next, links: nextLinks }
}
