const nf = (digits: number) =>
  new Intl.NumberFormat("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits })

// Indonesian shorthand: M is miliar (1e9), not million, and jt is juta.
export function rp(n: number) {
  if (n === 0) return "Rp0"
  if (Math.abs(n) >= 1e12) return `Rp${nf(2).format(n / 1e12)} T`
  if (Math.abs(n) >= 1e9) return `Rp${nf(1).format(n / 1e9)} M`
  if (Math.abs(n) >= 1e6) return `Rp${nf(0).format(n / 1e6)} jt`
  return `Rp${nf(0).format(n / 1e3)} rb`
}
export const rpFull = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`
export const pct = (n: number) => `${nf(1).format(n * 100)}%`
export const num = (n: number) => new Intl.NumberFormat("id-ID").format(n)

export const date = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso))

export const maskCif = (cif: string) => `${cif.slice(0, 2)}••••${cif.slice(-4)}`
export const maskKK = (kk: string) => `${kk.slice(0, 4)}••••••••${kk.slice(-4)}`
export const maskPhone = (p: string) => `${p.slice(0, 4)}-••••-${p.slice(-4)}`
export const phone = (p: string) => `${p.slice(0, 4)}-${p.slice(4, 8)}-${p.slice(8)}`
// "Pak" is an honorific, so the first word alone would lose the name.
export const shortName = (name: string) => (name.startsWith("Pak ") ? name : name.split(" ")[0])
// Seven digits keep the serial end and suffix, which tell accounts apart.
export function maskAccount(n: string) {
  let keep = 7
  return [...n].reverse().map((ch) => (/\d/.test(ch) ? (keep-- > 0 ? ch : "•") : ch)).reverse().join("")
}
