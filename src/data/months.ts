// Indonesian short months, the one purchase-month format every holding uses.

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

/** Months since year 0, so month arithmetic is plain subtraction. */
export const toIndex = (m: string) => {
  const [mon, year] = m.split(" ")
  return Number(year) * 12 + MONTHS.indexOf(mon)
}
export const toMonth = (i: number) => `${MONTHS[i % 12]} ${Math.floor(i / 12)}`
export const isoIndex = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1

/** The data position month, so nothing can be bought after it. */
export const NOW = toIndex("Nov 2026")
