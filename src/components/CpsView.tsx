import { Fragment, useState, type CSSProperties, type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import type { Account, Customer, Product } from "@/data/types"
import { holdingsOf, type Holding } from "@/data/funds"
import { bondsOf, type BondHolding } from "@/data/bonds"
import { cpsSummary, findCustomer, isMinor, isStale, PRODUCTS } from "@/lib/family"
import { date, maskAccount, maskCif, pct, rp, rpFull } from "@/lib/format"
import { cn } from "@/lib/cn"
import { ScrollBox, Chip, InfoTip, Kpis, Money, Peek, SegmentChip, StatusChip } from "./ui"
import { Bar, CATEGORICAL, Donut, Legend, ModeSwitch } from "./charts"

export const productLabel = (p: Product) => p.replace("RD ", "Reksadana ")

const unitFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const couponFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** One row of the composition tree. A node with children folds open, a leaf may carry a detail line. */
type Node = { key: string; label: ReactNode; v: number; sub?: ReactNode; children?: Node[] }

const fundNode = (h: Holding): Node => ({
  key: h.fund.name,
  label: h.fund.name,
  v: h.value,
  sub: `${h.fund.manager} · ${unitFmt.format(h.units)} unit · NAB ${unitFmt.format(h.fund.nav)} · imbal hasil 1 th ${pct(h.fund.return1y)}`,
})

const bondNode = (b: BondHolding): Node => ({
  key: b.bond.series,
  label: (
    <span className="inline-flex flex-wrap items-center gap-2">
      {b.bond.series}
      <Chip tone={b.bond.tradable ? "blue" : "slate"}>{b.bond.tradable ? "Tradeable" : "Non-tradeable"}</Chip>
    </span>
  ),
  v: b.nominal,
  sub: `Kupon ${couponFmt.format(b.bond.coupon * 100)}% · jatuh tempo ${b.bond.maturity}`,
})

/** Tabungan, Giro, Deposito, then Reksadana (its four types, then the funds), then Obligasi (its series). */
function tree(products: Record<Product, number>, accounts: Account[]): Node[] {
  const of = (p: Product) => accounts.filter((a) => a.product === p)
  const funds = PRODUCTS.filter((p) => p.startsWith("RD ") && products[p] > 0).map((p) => ({
    key: p,
    label: p.replace("RD ", ""),
    v: products[p],
    children: of(p).flatMap(holdingsOf).map(fundNode),
  }))
  const nodes: Node[] = []
  for (const p of PRODUCTS) {
    // The four reksadana types sit together in PRODUCTS, so the group takes the place of the first one.
    if (p === "RD Pasar Uang" && funds.length) nodes.push({ key: "Reksadana", label: "Reksadana", v: funds.reduce((s, n) => s + n.v, 0), children: funds })
    if (p.startsWith("RD ") || !(products[p] > 0)) continue
    const bonds = of(p).flatMap(bondsOf)
    nodes.push({ key: p, label: productLabel(p), v: products[p], children: bonds.length ? bonds.map(bondNode) : undefined })
  }
  return nodes
}

function Composition({ products, total, accounts }: { products: Record<Product, number>; total: number; accounts: Account[] }) {
  const [mode, setMode] = useState<"bar" | "pie">("bar")
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<string | null>(null)
  const toggle = (k: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n })
  const rows = PRODUCTS.filter((p) => products[p] > 0).map((p) => ({ p, v: products[p] }))
  // One fixed color per product, so a product keeps its color for every customer.
  const slices = rows.map(({ p, v }) => ({ key: p, label: productLabel(p), v, color: CATEGORICAL[PRODUCTS.indexOf(p)] }))

  // Behaviour: a row with children toggles open with a click or Enter/Space on its button. Each level indents 24px,
  // the chevron width plus its gap, so a child label starts under its parent label (16px below 28rem). Below 24rem the share moves under the balance.
  const render = (n: Node, level: number): ReactNode => {
    const isOpen = open.has(n.key)
    return (
      <Fragment key={n.key}>
        <tr className={cn("border-b border-line", n.children && "hover-dim cursor-pointer")} onClick={n.children && (() => toggle(n.key))}>
          <td className="py-3">
            <div className="flex items-start gap-2 pl-[calc(var(--level)*1rem)] @md:pl-[calc(var(--level)*1.5rem)]" style={{ "--level": level } as CSSProperties}>
              {n.children ? (
                <button
                  aria-expanded={isOpen}
                  onClick={(e) => { e.stopPropagation(); toggle(n.key) }}
                  className="flex items-start gap-2 text-left"
                >
                  <ChevronRight className={cn("mt-0.5 size-4 shrink-0 text-quiet transition-transform duration-150", isOpen && "rotate-90")} aria-hidden />
                  {n.label}
                </button>
              ) : (
                <>
                  <span className="w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block">{n.label}</span>
                    {n.sub && <span className="num mt-0.5 block text-xs text-quiet">{n.sub}</span>}
                  </span>
                </>
              )}
            </div>
          </td>
          <td className={cn("py-3 text-right whitespace-nowrap", level === 0 && "font-semibold")}>
            <Money value={rp(n.v)} full={rpFull(n.v)} />
            <span className="num block text-xs font-normal text-quiet @sm:hidden">{pct(n.v / total)}</span>
          </td>
          <td className="num hidden py-3 text-right text-quiet @sm:table-cell">{pct(n.v / total)}</td>
          <td className="hidden py-3 @md:table-cell"><Bar share={n.v / total} /></td>
        </tr>
        {isOpen && n.children?.map((c) => render(c, level + 1))}
      </Fragment>
    )
  }

  return (
    <section className="@container flex min-w-0 flex-col gap-3">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="heading-3 flex items-center gap-1">
          Komposisi produk
          <InfoTip label="Rincian reksadana dan obligasi">
            <p>Buka Reksadana atau Obligasi untuk melihat rinciannya. Nama reksa dana, manajer investasi, seri SBN, dan kupon sesuai produk yang dipasarkan BRI. Unit, NAB, imbal hasil, dan nominal merupakan angka ilustratif.</p>
          </InfoTip>
        </h3>
        <ModeSwitch mode={mode} setMode={setMode} label="Tampilan komposisi" />
      </div>
      {mode === "bar" ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-quiet">
              <th className="py-2 pl-6 font-normal">Produk</th>
              <th className="py-2 text-right font-normal">Saldo</th>
              <th className="hidden w-16 py-2 text-right font-normal @sm:table-cell">Porsi</th>
              <th className="hidden w-1/4 py-2 font-normal @md:table-cell">
                <span className="sr-only">Grafik porsi</span>
              </th>
            </tr>
          </thead>
          <tbody>{tree(products, accounts).map((n) => render(n, 0))}</tbody>
        </table>
      ) : (
        <div className="flex flex-col items-center gap-6 py-2 @md:flex-row">
          <Donut rows={slices} total={total} active={active} setActive={setActive} />
          <Legend rows={slices} total={total} active={active} setActive={setActive} />
        </div>
      )}
    </section>
  )
}

export function CpsView({ customer: c, compact }: { customer: Customer; compact?: boolean }) {
  const s = cpsSummary(c)
  const guardian = c.guardianCif ? findCustomer(c.guardianCif) : undefined
  const usd = c.accounts.find((a) => a.currency)

  return (
    <div className="@container flex flex-col gap-8">
      {!compact && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="heading-3">Customer Portfolio Statement</span>
            <SegmentChip segment={c.segment} />
            <StatusChip status={c.status} />
            {isMinor(c) && <Chip tone="warn">Di bawah umur</Chip>}
            {isStale(c) && <Chip tone="warn">Data belum diperbarui</Chip>}
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-quiet">
            <span>CIF <Peek masked={maskCif(c.cif)} full={c.cif} label="CIF" /></span>
            <span>PB/RM {c.pb}</span>
            <span>{c.branch}</span>
            <span>Posisi data {date(c.cpsAsOf)}</span>
          </p>
        </div>
      )}
      {guardian && <p className="-mt-4 text-sm text-quiet">Wali: {guardian.name}</p>}

      <Kpis
        className="@3xl:grid-cols-4"
        divider="@3xl:border-l @3xl:border-line @3xl:pl-6"
        items={[
          ["Total dana kelolaan", s.total],
          ["Dana pihak ketiga", s.dpk],
          ["Investasi", s.investasi],
          ["FBI YTD", s.fbiYtd],
        ].map(([label, v]) => ({ label: label as string, value: rp(v as number), full: rpFull(v as number) }))}
      />

      <div className="grid gap-10 @5xl:grid-cols-2">
        <Composition products={s.products} total={s.total} accounts={c.accounts} />

        <section className="flex min-w-0 flex-col gap-3">
          <h3 className="heading-3 flex min-h-10 items-center gap-1">
            Daftar rekening dan produk
            <InfoTip label="Daftar rekening dan produk">
              <p>CPS ini menampilkan portofolio individu. Data keluarga tersedia pada tab Family Linked dan Family Portfolio.</p>
              {usd?.currency && (
                <p>Saldo valas dikonversi ke rupiah dengan kurs per {date(c.cpsAsOf)}: US$1 = Rp{usd.currency.rate.toLocaleString("id-ID")}.</p>
              )}
            </InfoTip>
          </h3>
          <ScrollBox label="Tabel, geser ke samping">
          <table className="sticky-first w-full text-sm whitespace-nowrap">
            <thead>
              <tr className="border-b border-line text-left text-quiet">
                <th className="py-2 font-normal">Produk</th>
                <th className="py-2 font-normal whitespace-nowrap">No. rekening</th>
                <th className="py-2 font-normal">Dibuka</th>
                <th className="py-2 text-right font-normal">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {c.accounts.map((a) => (
                <tr key={a.id} className="border-b border-line last:border-0">
                  <td className="py-2">
                    {productLabel(a.product)}
                    {a.jointWithCifs?.length ? (
                      <Chip tone="blue" className="ml-2">
                        Gabungan dengan {a.jointWithCifs.map((x) => findCustomer(x)?.name).join(", ")}
                      </Chip>
                    ) : null}
                    {a.currency && <Chip className="ml-2">{a.currency.code}</Chip>}
                  </td>
                  <td className="py-2 text-quiet">
                    <Peek masked={maskAccount(a.number)} full={a.number} label={`nomor rekening ${productLabel(a.product)}`} />
                  </td>
                  <td className="num py-2 whitespace-nowrap text-quiet">{date(a.openDate)}</td>
                  <td className="py-2 text-right font-semibold whitespace-nowrap">
                    <Money value={rp(a.balanceIDR)} full={rpFull(a.balanceIDR)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </ScrollBox>
        </section>
      </div>

    </div>
  )
}
