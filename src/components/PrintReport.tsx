import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronDown, FileText, Printer, Users } from "lucide-react"
import { cn } from "@/lib/cn"
import type { Customer, Product } from "@/data/types"
import type { Family } from "@/lib/family"
import { byProduct, PRODUCTS } from "@/lib/family"
import { date, pct, rp, rpFull } from "@/lib/format"
import { CATEGORICAL, Donut, type Slice } from "./charts"
import { productLabel } from "./CpsView"
import { Button } from "./ui"

type Report = { title: string; name: string; subtitle: string; asOf: string; products: Record<Product, number>; total: number }

function familyReport(f: Family): Report {
  return {
    title: "Family Portfolio",
    name: `Keluarga ${f.anchor.name}`,
    subtitle: `${f.members.length} orang dalam satu KK`,
    asOf: f.anchor.cpsAsOf,
    products: f.products,
    total: f.total,
  }
}

function memberReport(c: Customer): Report {
  const products = byProduct(c.accounts)
  return {
    title: "Customer Portfolio Statement",
    name: c.name,
    subtitle: `${c.segment} · ${c.branch}`,
    asOf: c.cpsAsOf,
    products,
    total: PRODUCTS.reduce((s, p) => s + products[p], 0),
  }
}

/** One A4 page for the client: total funds and the product composition as a pie with values. */
function Sheet({ r }: { r: Report }) {
  const slices: Slice[] = PRODUCTS.filter((p) => r.products[p] > 0).map((p) => ({
    key: p, label: productLabel(p), v: r.products[p], color: CATEGORICAL[PRODUCTS.indexOf(p)],
  }))
  return (
    <div className="print-report flex-col gap-10 text-text">
      <header className="flex items-start justify-between border-b border-line pb-6">
        <div>
          <p className="text-sm text-quiet">{r.title}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{r.name}</h1>
          <p className="mt-1 text-sm text-quiet">{r.subtitle}</p>
        </div>
        <div className="text-right text-sm text-quiet">
          <p className="flex items-end justify-end text-text">
            <span className="font-logo text-2xl leading-none">P</span>
            <span className="-ml-0.5 pb-0.5 text-sm font-extrabold tracking-tight">prowealth</span>
          </p>
          <p className="mt-2">Posisi data {date(r.asOf)}</p>
        </div>
      </header>

      <section>
        <p className="text-sm text-quiet">Total dana kelolaan</p>
        <p className="num mt-1 text-4xl font-semibold tracking-tight">{rp(r.total)}</p>
        <p className="num mt-1 text-sm text-quiet">{rpFull(r.total)}</p>
      </section>

      <section className="flex flex-col gap-6">
        <h2 className="text-lg font-semibold">Komposisi produk</h2>
        <div className="flex items-center gap-12">
          <Donut rows={slices} total={r.total} active={null} setActive={() => {}} />
          <table className="flex-1 text-sm">
            <thead>
              <tr className="border-b border-line text-left text-quiet">
                <th className="py-2 font-normal">Produk</th>
                <th className="py-2 text-right font-normal">Nominal</th>
                <th className="py-2 text-right font-normal">Porsi</th>
              </tr>
            </thead>
            <tbody>
              {slices.map((s) => (
                <tr key={s.key} className="border-b border-line last:border-0">
                  <td className="py-3">
                    <span className="flex items-center gap-3">
                      <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: s.color }} />
                      {s.label}
                    </span>
                  </td>
                  <td className="num py-3 text-right font-semibold">{rp(s.v)}</td>
                  <td className="num py-3 text-right text-quiet">{pct(s.v / r.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-text font-semibold">
                <td className="py-3">Total</td>
                <td className="num py-3 text-right">{rp(r.total)}</td>
                <td className="num py-3 text-right">100,0%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <footer className="mt-auto border-t border-line pt-4 text-xs text-quiet">
        Prototype, data fiktif. Dokumen ini disusun untuk keperluan diskusi dan bukan merupakan laporan resmi BRI.
      </footer>
    </div>
  )
}

/** "Cetak" with a choice: the family portfolio, or one member's statement. */
export function PrintMenu({ family: f }: { family: Family }) {
  const [open, setOpen] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", esc)
    }
  }, [open])

  // Render the sheet first, then open the print dialog. Clear it once printing is done.
  useEffect(() => {
    if (!report) return
    const done = () => setReport(null)
    addEventListener("afterprint", done, { once: true })
    const t = requestAnimationFrame(() => window.print())
    return () => {
      cancelAnimationFrame(t)
      removeEventListener("afterprint", done)
    }
  }, [report])

  const pick = (r: Report) => {
    setOpen(false)
    setReport(r)
  }
  // Each option reads as a button: icon, hover tint in the accent, and a pointer.
  const item = "group flex w-full cursor-pointer items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm transition-colors duration-150 hover:bg-accent-soft hover:text-accent focus-visible:bg-accent-soft focus-visible:text-accent"
  const icon = "size-4 shrink-0 text-quiet transition-colors duration-150 group-hover:text-accent group-focus-visible:text-accent"

  return (
    <div ref={box} className="no-print relative">
      <Button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Printer className="size-4" aria-hidden /> Cetak <ChevronDown className="size-4" aria-hidden />
      </Button>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-(--z-tooltip) mt-2 w-72 rounded-md border border-line bg-card p-1 shadow-drawer">
          <button role="menuitem" className={cn(item, "font-semibold")} onClick={() => pick(familyReport(f))}>
            <Users className={icon} aria-hidden />
            <span className="flex-1">Family Portfolio</span>
          </button>
          <p className="mt-1 border-t border-line px-3 pt-2 pb-1 text-xs font-semibold tracking-wider text-quiet uppercase">CPS per individu</p>
          {f.members.map((m) => (
            <button key={m.customer.cif} role="menuitem" className={item} onClick={() => pick(memberReport(m.customer))}>
              <FileText className={icon} aria-hidden />
              <span className="flex-1">{m.customer.name}</span>
              <span className="text-xs text-quiet group-hover:text-accent">{m.label}</span>
            </button>
          ))}
        </div>
      )}
      {report && createPortal(<Sheet r={report} />, document.body)}
    </div>
  )
}
