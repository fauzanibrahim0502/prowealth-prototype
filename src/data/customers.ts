import type { Account, Customer, FamilyLink, Product } from "./types"
import { holdingsOf } from "./funds"

// Synthetic data only. All names and numbers are fictional.
// Bancassurance and BRIDS - Stock balances were moved out of Deposito, so every PRD family and member total shows the same.
// src/data/data.test.ts checks every rule these numbers must follow. Run `pnpm test` after any change here.

const M = 1_000_000_000
const JT = 1_000_000

let seq = 1000
/** BRI-style 15-digit number, fictional: branch 0234, product 01, serial, suffix. */
const accountNumber = (n: number) => `0234-01-${String(n).padStart(6, "0")}-50-${n % 10}`
type Row = Partial<Record<Product, number>>

/** The first account opens on the given date. Each next product opens 7 months later, never after 1 Oct 2026. */
const openedLater = (date: string, months: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  const iso = d.toISOString().slice(0, 10)
  return iso < "2026-10-01" ? iso : "2026-10-01"
}

/** One account per product, amounts in miliar. */
function accounts(cif: string, row: Row, openDate = "2018-03-12"): Account[] {
  return Object.entries(row)
    .filter(([, v]) => v !== undefined)
    .map(([product, v], i) => {
      seq += 7
      return {
        id: `${cif}-${product}`,
        product: product as Product,
        number: accountNumber(seq),
        balanceIDR: Math.round((v as number) * M),
        openDate: openedLater(openDate, i * 7),
      }
    })
}

const PB = "Fauzan Ibrahim"
const BR = "SLP Makassar"
const AS_OF = "2026-11-29"

/** Fictional KTP addresses in Makassar. One household per KK, so every member of a KK shares one address. */
const STREETS = [
  "Jl. Boulevard No. 18, Kel. Masale, Kec. Panakkukang",
  "Jl. Hertasning Raya No. 42, Kel. Tidung, Kec. Rappocini",
  "Jl. Sultan Alauddin No. 7, Kel. Mangasa, Kec. Tamalate",
  "Jl. Andi Pettarani No. 115, Kel. Banta-Bantaeng, Kec. Rappocini",
  "Jl. Somba Opu No. 23, Kel. Losari, Kec. Ujung Pandang",
  "Jl. Pengayoman No. 9, Kel. Pandang, Kec. Panakkukang",
  "Jl. Toddopuli Raya No. 61, Kel. Borong, Kec. Manggala",
]
const address = (key: string) => `${STREETS[Number(key.slice(-2)) % STREETS.length]}, Kota Makassar, Sulawesi Selatan`

/** NIK layout: 6-digit region, birth date as DDMMYY (day plus 40 for women), 4-digit serial. */
function nik(c: { cif: string; kk: string | null; birthDate: string; gender?: "L" | "P" }) {
  const [y, m, d] = c.birthDate.split("-")
  const day = String(Number(d) + (c.gender === "P" ? 40 : 0)).padStart(2, "0")
  return `737104${day}${m}${y.slice(2)}${c.cif.slice(-4)}`
}

function customer(c: Omit<Customer, "kkQuality" | "status" | "pb" | "branch" | "cpsAsOf" | "accountOpenDate" | "nik" | "phone" | "address"> & Partial<Customer>): Customer {
  return {
    kkQuality: "OK",
    status: "Aktif",
    pb: PB,
    branch: BR,
    cpsAsOf: AS_OF,
    accountOpenDate: "2015-06-01",
    nik: nik(c),
    phone: `0812${c.cif.slice(-8)}`,
    address: address(c.kk ?? c.cif),
    ...c,
    fbiYtd: c.fbiYtd && c.fbiYtd + (seed(c.cif) % 1_000_000),
    accounts: settle(c.accounts),
  }
}

const seed = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 23)

/**
 * Makes balances look like a real statement while every total keeps the value the screen shows:
 * - a mutual fund row is a round purchase amount, and its balance becomes the market value of the units bought
 * - Tabungan absorbs the fund gain or loss, plus an uneven tail under Rp500 rb, because real savings balances are
 *   never round. Giro gives the tail back when there is one. Without a Giro the total moves by less than Rp500 rb,
 *   which never changes a total as the screen rounds it.
 * Deposito, bonds, stock lots and policies keep the amounts written in the rows.
 */
function settle(accs: Account[]): Account[] {
  let shift = 0
  const out = accs.map((a) => {
    if (!a.product.startsWith("RD ") || a.balanceIDR <= 0 || a.costIDR !== undefined) return a
    const bought = { ...a, costIDR: a.balanceIDR }
    const value = holdingsOf(bought).reduce((s, h) => s + h.value, 0)
    shift += value - a.balanceIDR
    return { ...bought, balanceIDR: value }
  })
  const savings = out.find((a) => a.product === "Tabungan" && a.balanceIDR > 0)
  const current = out.find((a) => a.product === "Giro" && a.balanceIDR > 0)
  if (!savings) {
    if (shift) throw new Error(`${accs[0]?.id}: a mutual fund needs a Tabungan to absorb its gain`)
    return out
  }
  const tail = seed(savings.id) % 500_000
  return out.map((a) => (a === savings ? { ...a, balanceIDR: a.balanceIDR - shift + tail } : a === current ? { ...a, balanceIDR: a.balanceIDR - tail } : a))
}

const KK_A = "7371000000000001"
const KK_B = "7371000000000002"
const KK_F = "7371000000000006"
const KK_G = "7371000000000007"

/* Family A: Otiv, the primary demo. Family total Rp45,3 M. */
const familyA: Customer[] = [
  customer({
    cif: "0012345678", name: "Otiv", gender: "L", segment: "Private", kk: KK_A, birthDate: "1974-04-18", fbiYtd: 48 * JT,
    accountOpenDate: "2009-02-10",
    accounts: accounts("0012345678", {
      Tabungan: 4.20680042, Giro: 3.1, Deposito: 17.0,
      "RD Pasar Uang": 1.5, "RD Pendapatan Tetap": 2.3, "RD Campuran": 1.2, "RD Saham": 1.8,
      Obligasi: 5.8, "BRIDS - Stock": 0.681605, Bancassurance: 0.81159458,
    }, "2009-02-10"),
  }),
  customer({
    cif: "0012345679", name: "Sari", gender: "P", segment: "Prioritas", kk: KK_A, birthDate: "1977-09-02", fbiYtd: 6.5 * JT,
    pb: "Dian Pratiwi", accountOpenDate: "2012-07-21",
    accounts: accounts("0012345679", { Tabungan: 1.6, Giro: 0.3, Deposito: 1.6, "RD Pasar Uang": 0.3, Bancassurance: 0.4 }, "2012-07-21"),
  }),
  customer({
    cif: "0012345680", name: "Raka", gender: "L", segment: "Non LNP", kk: KK_A, birthDate: "2003-01-15", fbiYtd: 0.9 * JT,
    pb: "Andi Saputra", accountOpenDate: "2021-03-03",
    accounts: accounts("0012345680", { Tabungan: 0.45, "RD Saham": 0.15 }, "2021-03-03"),
  }),
  customer({
    cif: "0012345681", name: "Ratna", gender: "P", segment: "Prioritas", kk: KK_A, birthDate: "1950-11-30", fbiYtd: 3.2 * JT,
    pb: "Dian Pratiwi", accountOpenDate: "1998-05-14",
    accounts: accounts("0012345681", { Tabungan: 0.9, Deposito: 0.705, Obligasi: 0.2, "BRIDS - Stock": 0.295 }, "1998-05-14"),
  }),
]

/* Family F: two Private, a joint Deposito of Rp4,0 M, and a minor. Family total Rp78,8 M. */
const jointF: Account = {
  id: "joint-F-deposito", product: "Deposito", number: "0234-01-004410-30-2", balanceIDR: 4 * M, openDate: "2020-08-01",
}
const familyF: Customer[] = [
  customer({
    cif: "0023456701", name: "Budi Santoso", gender: "L", segment: "Private", kk: KK_F, birthDate: "1970-06-11", fbiYtd: 61 * JT,
    accountOpenDate: "2006-10-02",
    accounts: [
      ...accounts("0023456701", {
        Tabungan: 5.0, Giro: 2.0, Deposito: 26.0,
        "RD Pasar Uang": 2.0, "RD Pendapatan Tetap": 3.0, "RD Campuran": 2.0, "RD Saham": 2.0,
        Obligasi: 6.0,
      }),
      { ...jointF, jointWithCifs: ["0023456702"] },
    ],
  }),
  customer({
    cif: "0023456702", name: "Wati Santoso", gender: "P", segment: "Private", kk: KK_F, birthDate: "1973-02-27", fbiYtd: 34 * JT,
    accountOpenDate: "2008-04-19",
    accounts: [
      ...accounts("0023456702", {
        Tabungan: 3.0, Giro: 1.0, Deposito: 10.0,
        "RD Pasar Uang": 1.0, "RD Pendapatan Tetap": 2.0, "RD Campuran": 1.0, "RD Saham": 2.0,
        Obligasi: 6.0,
      }),
      { ...jointF, jointWithCifs: ["0023456701"] },
    ],
  }),
  customer({
    cif: "0023456703", name: "Dewi Santoso", gender: "P", segment: "Non LNP", kk: KK_F, birthDate: "2011-12-05", fbiYtd: 0.4 * JT,
    guardianCif: "0023456702", pb: "Andi Saputra", accountOpenDate: "2019-01-07",
    accounts: accounts("0023456703", { Tabungan: 0.5, "RD Pasar Uang": 0.3 }),
  }),
]

/* Family G: member statuses. Family total Rp44,5 M. */
const familyG: Customer[] = [
  customer({
    cif: "0034567801", name: "Hendra Wijaya", gender: "L", segment: "Private", kk: KK_G, birthDate: "1968-08-08", fbiYtd: 52 * JT,
    accounts: accounts("0034567801", {
      Tabungan: 3.0, Giro: 2.5, Deposito: 22.0,
      "RD Pasar Uang": 2.0, "RD Pendapatan Tetap": 3.0, "RD Campuran": 1.5, "RD Saham": 2.0,
      Obligasi: 5.0,
    }),
  }),
  customer({
    cif: "0034567802", name: "Lina Wijaya", gender: "P", segment: "Prioritas", kk: KK_G, birthDate: "1971-03-19", fbiYtd: 0,
    status: "Dormant", pb: "Dian Pratiwi",
    accounts: accounts("0034567802", { Tabungan: 0.3 }),
  }),
  customer({
    cif: "0034567803", name: "Pak Salim", gender: "L", segment: "Prioritas", kk: KK_G, birthDate: "1941-01-22", fbiYtd: 0,
    status: "Meninggal", pb: "Dian Pratiwi",
    accounts: accounts("0034567803", { Tabungan: 0.7, Deposito: 2.5 }),
  }),
  customer({
    cif: "0034567804", name: "Tia Wijaya", gender: "P", segment: "Non LNP", kk: KK_G, birthDate: "1999-10-10", fbiYtd: 0,
    status: "Rekening ditutup", pb: "Andi Saputra",
    accounts: accounts("0034567804", { Tabungan: 0 }),
  }),
]

/* Family B: 9 verified members (10 people, the design maximum), one USD deposito, one stale CPS, one pending link. */
const usdB: Account = {
  id: "0045678903-usd", product: "Deposito", number: "0234-01-007781-30-5", balanceIDR: 100_000 * 18_000,
  currency: { code: "USD", amount: 100_000, rate: 18_000 }, openDate: "2022-02-14",
}
const familyB: Customer[] = [
  customer({
    cif: "0045678901", name: "Gunawan Halim", gender: "L", segment: "Private", kk: KK_B, birthDate: "1962-05-30", fbiYtd: 57 * JT,
    accounts: accounts("0045678901", {
      Tabungan: 4.0, Giro: 5.0, Deposito: 20.0,
      "RD Pasar Uang": 2.0, "RD Pendapatan Tetap": 4.0, "RD Campuran": 2.0, "RD Saham": 3.0,
      Obligasi: 6.0,
    }),
  }),
  customer({ cif: "0045678902", name: "Melinda Halim", gender: "P", segment: "Prioritas", kk: KK_B, birthDate: "1966-07-12", fbiYtd: 7.1 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0045678902", { Tabungan: 1.5, Deposito: 3.0, "RD Campuran": 1.0 }) }),
  customer({ cif: "0045678903", name: "Kevin Halim", gender: "L", segment: "Prioritas", kk: KK_B, birthDate: "1990-02-03", fbiYtd: 2.8 * JT, pb: "Dian Pratiwi",
    accounts: [...accounts("0045678903", { Tabungan: 0.8 }), usdB] }),
  customer({ cif: "0045678904", name: "Clara Halim", gender: "P", segment: "Non LNP", kk: KK_B, birthDate: "1994-09-21", fbiYtd: 0.6 * JT, pb: "Andi Saputra",
    accounts: accounts("0045678904", { Tabungan: 0.5, "RD Pasar Uang": 0.2 }) }),
  customer({ cif: "0045678905", name: "Bryan Halim", gender: "L", segment: "Non LNP", kk: KK_B, birthDate: "2010-04-17", fbiYtd: 0.1 * JT, pb: "Andi Saputra",
    guardianCif: "0045678902", accounts: accounts("0045678905", { Tabungan: 0.35 }) }),
  customer({ cif: "0045678906", name: "Lies Halim", gender: "P", segment: "Prioritas", kk: KK_B, birthDate: "1940-12-01", fbiYtd: 2.2 * JT, pb: "Dian Pratiwi",
    cpsAsOf: "2026-11-24", accounts: accounts("0045678906", { Tabungan: 0.6, Deposito: 2.5 }) }),
  customer({ cif: "0045678907", name: "Hartono Halim", gender: "L", segment: "Prioritas", kk: KK_B, birthDate: "1965-08-25", fbiYtd: 3.0 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0045678907", { Tabungan: 0.4, Deposito: 1.0, Obligasi: 0.5 }) }),
  customer({ cif: "0045678908", name: "Nadia Putri", gender: "P", segment: "Non LNP", kk: KK_B, birthDate: "1993-11-11", fbiYtd: 0.3 * JT, pb: "Andi Saputra",
    accounts: accounts("0045678908", { Tabungan: 0.5 }) }),
  customer({ cif: "0045678910", name: "Jessica Halim", gender: "P", segment: "Non LNP", kk: KK_B, birthDate: "1998-03-08", fbiYtd: 0.2 * JT, pb: "Andi Saputra",
    accounts: accounts("0045678910", { Tabungan: 0.3 }) }),
  customer({ cif: "0045678911", name: "Rudy Halim", gender: "L", segment: "Prioritas", kk: KK_B, birthDate: "1960-01-19", fbiYtd: 2.6 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0045678911", { Tabungan: 0.5, Deposito: 1.5 }) }),
  customer({ cif: "0045678909", name: "Felix Tan", gender: "L", segment: "Non LNP", kk: KK_B, birthDate: "1995-06-06", fbiYtd: 0, pb: "Andi Saputra",
    accounts: accounts("0045678909", { Tabungan: 0.2 }) }),
]

/* Single-purpose customers for the empty and error states. */
const singles: Customer[] = [
  customer({ cif: "0056789001", name: "Anton Kusuma", segment: "Private", kk: "7371000000000003", birthDate: "1969-03-03", fbiYtd: 39 * JT,
    accounts: accounts("0056789001", { Tabungan: 3.0, Deposito: 22.0, "RD Pendapatan Tetap": 4.0, Obligasi: 3.0, "BRIDS - Stock": 2.0, Bancassurance: 1.0 }) }),
  customer({ cif: "0056789002", name: "Lukas Gunadi", gender: "L", segment: "Private", kk: "7371000000000004", birthDate: "1972-12-12", fbiYtd: 31 * JT,
    accounts: accounts("0056789002", { Tabungan: 2.5, Giro: 1.5, Deposito: 18.0, "RD Saham": 3.0 }) }),
  customer({ cif: "0056789003", name: "Erna Gunadi", gender: "P", segment: "Prioritas", kk: "7371000000000004", birthDate: "1975-05-05", fbiYtd: 2 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0056789003", { Tabungan: 1.2, Deposito: 1.0 }) }),
  customer({ cif: "0056789004", name: "Maya Lestari", gender: "P", segment: "Private", kk: "7371000000000005", birthDate: "1980-01-25", fbiYtd: 27 * JT,
    accounts: accounts("0056789004", { Tabungan: 2.0, Deposito: 15.0, "RD Campuran": 2.5, Obligasi: 2.5 }) }),
  customer({ cif: "0056789005", name: "Arif Lestari", gender: "L", segment: "Prioritas", kk: "7371000000000005", birthDate: "1978-08-17", fbiYtd: 1.5 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0056789005", { Tabungan: 1.0, Deposito: 1.5 }) }),
  customer({ cif: "0056789006", name: "Rudi Hartanto", segment: "Prioritas", kk: "7371000000000009", birthDate: "1976-04-04", fbiYtd: 2.4 * JT, pb: "Dian Pratiwi",
    accounts: accounts("0056789006", { Tabungan: 1.0, Deposito: 1.2 }) }),
  customer({ cif: "0056789007", name: "Sinta Hartanto", segment: "Non LNP", kk: "7371000000000009", birthDate: "1979-09-09", fbiYtd: 0.2 * JT, pb: "Andi Saputra",
    accounts: accounts("0056789007", { Tabungan: 0.4 }) }),
  // Rina moved from KK ...0010 to ...0011. Only the new KK counts (EC-02).
  customer({ cif: "0056789008", name: "Rina Marlina", segment: "Private", kk: "7371000000000011", birthDate: "1985-02-14", fbiYtd: 22 * JT,
    accounts: accounts("0056789008", { Tabungan: 2.0, Deposito: 14.0, "RD Pasar Uang": 2.0 }) }),
  customer({ cif: "0056789009", name: "Yoga Pratama", segment: "Private", kk: null, kkQuality: "KK kosong", birthDate: "1983-07-07", fbiYtd: 20 * JT,
    accounts: accounts("0056789009", { Tabungan: 2.0, Deposito: 16.0 }) }),
  customer({ cif: "0056789010", name: "Zaki Ramadhan", segment: "Private", kk: "7371000000000012", kkQuality: "KK konflik", birthDate: "1981-10-30", fbiYtd: 24 * JT,
    accounts: accounts("0056789010", { Tabungan: 3.0, Deposito: 17.0 }) }),
]

export const customers: Customer[] = [...familyA, ...familyF, ...familyG, ...familyB, ...singles]

const v = (cif: string, relation: FamilyLink["members"][number]["relation"]) =>
  ({ cif, relation, status: "Terverifikasi" as const, verifiedAt: "2026-11-01" })

export const familyLinks: FamilyLink[] = [
  { kk: KK_A, refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-20" },
    members: [v("0012345679", "Pasangan"), v("0012345680", "Anak"), v("0012345681", "Orang tua")] },
  { kk: KK_F, refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-22" },
    members: [v("0023456702", "Pasangan"), v("0023456703", "Anak")] },
  { kk: KK_G, refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-18" },
    members: [v("0034567802", "Pasangan"), v("0034567803", "Orang tua"), v("0034567804", "Anak")] },
  { kk: KK_B, refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-15" },
    members: [
      v("0045678902", "Pasangan"), v("0045678903", "Anak"), v("0045678904", "Anak"), v("0045678905", "Anak"),
      v("0045678906", "Orang tua"), v("0045678907", "Saudara"), { ...v("0045678908", "Lainnya"), detail: "Menantu" }, v("0045678910", "Anak"), v("0045678911", "Saudara"),
      { cif: "0045678909", relation: "Lainnya", status: "Menunggu verifikasi" },
    ] },
  { kk: "7371000000000003", refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-10" }, members: [] },
  { kk: "7371000000000004", refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-10-11" },
    members: [{ cif: "0056789003", relation: "Pasangan", status: "Menunggu verifikasi" }] },
  { kk: "7371000000000005", refreshedAt: "2026-11-01", consent: { status: "Belum ada" },
    members: [v("0056789005", "Pasangan")] },
  { kk: "7371000000000011", refreshedAt: "2026-11-01", consent: { status: "Ada", at: "2026-11-01" }, members: [] },
]

export const demoHints = [
  { label: "Otiv", kk: KK_A, cif: "0012345678", note: "Keluarga dengan tiga anggota terhubung" },
  { label: "Wati", kk: KK_F, cif: "0023456702", note: "Pencarian melalui anggota, rekening gabungan" },
  { label: "Hendra", kk: KK_G, cif: "0034567801", note: "Status dormant, rekening ditutup, dan meninggal" },
  { label: "Gunawan", kk: KK_B, cif: "0045678901", note: "Sepuluh orang, saldo valas, data belum diperbarui" },
  { label: "Anton", kk: "7371000000000003", cif: "0056789001", note: "Satu-satunya nasabah BRI dalam KK" },
  { label: "Lukas", kk: "7371000000000004", cif: "0056789002", note: "Hubungan keluarga dalam proses verifikasi" },
  { label: "Maya", kk: "7371000000000005", cif: "0056789004", note: "Persetujuan nasabah belum tersedia" },
  { label: "Rudi", kk: "7371000000000009", cif: "0056789006", note: "KK tanpa nasabah Private" },
  { label: "Yoga", kk: "7371000000000013", cif: "0056789009", note: "Data KK tidak tersedia" },
  { label: "Rina (KK lama)", kk: "7371000000000010", cif: "0056789008", note: "Nomor KK lama setelah pindah KK" },
]

export const TODAY = "2026-11-30"
