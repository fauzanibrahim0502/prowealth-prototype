import { Fragment, useState, type CSSProperties, type ReactNode } from "react"
import { ChevronRight } from "lucide-react"
import type { Account, Customer, Product } from "@/data/types"
import { holdingsOf, type Holding } from "@/data/funds"
import { bondsOf, type BondHolding } from "@/data/bonds"
import { stocksOf, type StockHolding } from "@/data/stocks"
import { policiesOf, type Policy } from "@/data/insurance"
import { cpsSummary, findCustomer, groupOf, isMinor, isStale, PERIODS, PRODUCT_GROUPS, PRODUCTS, profitability, type Period } from "@/lib/family"
import { date, maskAccount, maskCif, pct, rp, rpFull } from "@/lib/format"
import { cn } from "@/lib/cn"
import { ScrollBox, Chip, InfoTip, Kpis, Money, Peek, revenueKpi, SegmentChip, StatusChip } from "./ui"
import { Bar, CATEGORICAL, Donut, Legend, ModeSwitch } from "./charts"

export const productLabel = (p: Product) => p.replace("RD ", "Reksadana ")

/** Pie slices per product group, colored by the group position so a group keeps its color everywhere. */
export const groupSlices = (products: Record<Product, number>) =>
  PRODUCT_GROUPS.map((g, i) => ({ key: g, label: g as string, v: PRODUCTS.filter((p) => groupOf(p) === g).reduce((s, p) => s + products[p], 0), color: CATEGORICAL[i] })).filter((s) => s.v > 0)

const unitFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const couponFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Fixed proportional columns, so detail tables keep even gaps whatever the content. */
const Cols = ({ widths }: { widths: number[] }) => (
  <colgroup>
    {widths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}
  </colgroup>
)

const detailHead = "border-b border-line text-left text-quiet"

/** Gain or loss with its sign and colour, and the percentage of the purchase amount under it. */
function Gain({ value, cost }: { value: number; cost: number }) {
  const g = value - cost
  return (
    <span className={cn("num block", g < 0 ? "text-danger" : "text-ok")}>
      <span className="block">{g < 0 ? "−" : "+"}{rpFull(Math.abs(g))}</span>
      <span className="block text-xs">{g < 0 ? "▼" : "▲"} {pct(Math.abs(g) / cost)}</span>
    </span>
  )
}

/** Fund-level holdings behind one reksadana type, at purchase and at the latest NAB. Names and managers are real, figures are illustrative. */
function FundDetail({ holdings }: { holdings: Holding[] }) {
  const cost = holdings.reduce((s, h) => s + h.cost, 0)
  const value = holdings.reduce((s, h) => s + h.value, 0)
  return (
    <table className="w-full min-w-4xl table-fixed text-sm">
      <Cols widths={[22, 11, 10, 15, 10, 15, 17]} />
      <thead>
        <tr className={detailHead}>
          <th className="py-2 font-normal">Reksa dana</th>
          <th className="py-2 text-right font-normal">Unit</th>
          <th className="py-2 text-right font-normal whitespace-nowrap">NAB/unit beli</th>
          <th className="py-2 text-right font-normal">Nominal beli</th>
          <th className="py-2 text-right font-normal whitespace-nowrap">NAB/unit terkini</th>
          <th className="py-2 text-right font-normal">Nilai pasar</th>
          <th className="py-2 text-right font-normal whitespace-nowrap">PNL</th>
        </tr>
      </thead>
      <tbody>
        {holdings.map((h) => (
          <tr key={h.fund.name} className="border-b border-line">
            <td className="py-2">
              <span className="block">{h.fund.name}</span>
              <span className="block text-xs text-quiet">{h.fund.manager}</span>
            </td>
            <td className="num py-2 text-right">{unitFmt.format(h.units)}</td>
            <td className="num py-2 text-right">{unitFmt.format(h.buyNav)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(h.cost)}</td>
            <td className="num py-2 text-right">{unitFmt.format(h.fund.nav)}</td>
            <td className="num py-2 text-right font-semibold whitespace-nowrap">{rpFull(h.value)}</td>
            <td className="py-2 text-right whitespace-nowrap"><Gain value={h.value} cost={h.cost} /></td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="font-semibold">
          <td className="py-2">Total</td>
          <td colSpan={2} />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(cost)}</td>
          <td />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(value)}</td>
          <td className="py-2 text-right whitespace-nowrap"><Gain value={value} cost={cost} /></td>
        </tr>
      </tfoot>
    </table>
  )
}

const priceFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const priceTag = (p: number) => (p === 100 ? "Par" : p > 100 ? "Premium" : "Diskon")

/** Bond series behind the Obligasi row, at purchase and at today's price. Columns size to their content and never wrap, so the table scrolls instead of squeezing. Series and coupons are real 2026 SBN ritel, the rest is illustrative. */
function BondDetail({ bonds }: { bonds: BondHolding[] }) {
  const sum = (k: "nominal" | "paid" | "market") => bonds.reduce((s, b) => s + b[k], 0)
  const th = "py-2 text-right font-normal whitespace-nowrap"
  return (
    <table className="w-full text-sm whitespace-nowrap">
      <thead>
        <tr className={detailHead}>
          <th className="py-2 font-normal">Seri</th>
          <th className={th}>Kupon</th>
          <th className={th}>Jatuh tempo</th>
          <th className={th}>Bulan beli</th>
          <th className={th}>Harga beli</th>
          <th className={th}>Face value</th>
          <th className={th}>Nominal dibayar</th>
          <th className={th}>YTM beli</th>
          <th className={th}>Harga pasar</th>
          <th className={th}>Market value</th>
          <th className={th}>YTM kini</th>
          <th className={th}>PNL</th>
        </tr>
      </thead>
      <tbody>
        {bonds.map((b) => (
          <tr key={b.bond.series} className="border-b border-line">
            <td className="py-2">
              <span className="flex items-center gap-2">
                {b.bond.series}
                <Chip tone={b.bond.tradable ? "blue" : "slate"}>{b.bond.tradable ? "Tradeable" : "Non-tradeable"}</Chip>
              </span>
            </td>
            <td className="num py-2 text-right">{couponFmt.format(b.bond.coupon * 100)}%</td>
            <td className="num py-2 text-right whitespace-nowrap">{b.bond.maturity}</td>
            <td className="num py-2 text-right whitespace-nowrap">{b.buyMonth}</td>
            <td className="py-2 text-right">
              <span className="inline-flex items-center gap-2">
                <Chip tone="slate">{priceTag(b.buyPrice)}</Chip>
                <span className="num">{priceFmt.format(b.buyPrice)}</span>
              </span>
            </td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(b.nominal)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(b.paid)}</td>
            <td className="num py-2 text-right">{couponFmt.format(b.ytmBuy * 100)}%</td>
            <td className="num py-2 text-right">{priceFmt.format(b.marketPrice)}</td>
            <td className="num py-2 text-right font-semibold whitespace-nowrap">{rpFull(b.market)}</td>
            <td className="num py-2 text-right">{couponFmt.format(b.ytmNow * 100)}%</td>
            <td className="py-2 text-right whitespace-nowrap"><Gain value={b.market} cost={b.paid} /></td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="font-semibold">
          <td className="py-2">Total</td>
          <td colSpan={4} />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(sum("nominal"))}</td>
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(sum("paid"))}</td>
          <td colSpan={2} />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(sum("market"))}</td>
          <td />
          <td className="py-2 text-right whitespace-nowrap"><Gain value={sum("market")} cost={sum("paid")} /></td>
        </tr>
      </tfoot>
    </table>
  )
}

const idr = new Intl.NumberFormat("id-ID")

/** Stocks behind the BRIDS - Stock row: lots, purchase, market, PNL and the weight of each stock. */
function StockDetail({ stocks }: { stocks: StockHolding[] }) {
  const cost = stocks.reduce((s, x) => s + x.cost, 0)
  const value = stocks.reduce((s, x) => s + x.value, 0)
  const th = "py-2 text-right font-normal whitespace-nowrap"
  return (
    <table className="w-full text-sm whitespace-nowrap">
      <thead>
        <tr className={detailHead}>
          <th className="py-2 font-normal">Kode · nama produk</th>
          <th className={th}>Lot</th>
          <th className={th}>Avg harga beli</th>
          <th className={th}>Nominal beli</th>
          <th className={th}>Harga market</th>
          <th className={th}>Nilai pasar</th>
          <th className={th}>PNL</th>
          <th className={th}>Bobot</th>
        </tr>
      </thead>
      <tbody>
        {stocks.map((s) => (
          <tr key={s.stock.code} className="border-b border-line">
            <td className="py-2">
              <span className="block font-semibold">{s.stock.code}</span>
              <span className="block text-xs text-quiet">{s.stock.name}</span>
            </td>
            <td className="py-2 text-right">
              <span className="num block">{idr.format(s.lots)}</span>
              <span className="num block text-xs text-quiet">{idr.format(s.shares)} lbr</span>
            </td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(s.avgPrice)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(s.cost)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(s.stock.price)}</td>
            <td className="num py-2 text-right font-semibold whitespace-nowrap">{rpFull(s.value)}</td>
            <td className="py-2 text-right whitespace-nowrap"><Gain value={s.value} cost={s.cost} /></td>
            <td className="num py-2 text-right">{pct(s.value / value)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="font-semibold">
          <td className="py-2">Total</td>
          <td colSpan={2} />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(cost)}</td>
          <td />
          <td className="num py-2 text-right whitespace-nowrap">{rpFull(value)}</td>
          <td className="py-2 text-right whitespace-nowrap"><Gain value={value} cost={cost} /></td>
          <td className="num py-2 text-right">{pct(1)}</td>
        </tr>
      </tfoot>
    </table>
  )
}

/** Policies behind the Bancassurance row, with the columns of the ProWealth Bancassurance table. */
function PolicyDetail({ policies }: { policies: Policy[] }) {
  return (
    <table className="w-full min-w-3xl table-fixed text-sm">
      <Cols widths={[13, 22, 10, 7, 16, 16, 16]} />
      <thead>
        <tr className={detailHead}>
          <th className="py-2 font-normal whitespace-nowrap">Policy number</th>
          <th className="py-2 font-normal">Nama produk</th>
          <th className="py-2 font-normal whitespace-nowrap">Mata uang</th>
          <th className="py-2 text-right font-normal">NAV</th>
          <th className="py-2 text-right font-normal">Saldo nilai investasi</th>
          <th className="py-2 text-right font-normal">Saldo nilai tunai</th>
          <th className="py-2 text-right font-normal">Total saldo</th>
        </tr>
      </thead>
      <tbody>
        {policies.map((p) => (
          <tr key={p.number} className="border-b border-line last:border-0">
            <td className="num py-2">{p.number}</td>
            <td className="py-2">{p.product}</td>
            <td className="py-2">IDR</td>
            <td className="num py-2 text-right">{idr.format(p.nav)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(p.investment)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(p.cashValue)}</td>
            <td className="num py-2 text-right whitespace-nowrap">{rpFull(p.investment + p.cashValue)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The detail table behind one product row, or nothing for savings, current accounts and deposits. */
function detailOf(list: Account[]): ReactNode {
  const bonds = list.flatMap(bondsOf)
  if (bonds.length) return <BondDetail bonds={bonds} />
  const stocks = list.flatMap(stocksOf)
  if (stocks.length) return <StockDetail stocks={stocks} />
  const policies = list.flatMap(policiesOf)
  return policies.length ? <PolicyDetail policies={policies} /> : undefined
}

/** One row of the composition tree. A row folds open to child rows, or to a detail table with its own columns. */
type Node = { key: string; label: ReactNode; v: number; children?: Node[]; detail?: ReactNode }

/** Tabungan, Giro, Deposito, then Reksadana (its four types, then the funds), then Obligasi (its series). */
function tree(products: Record<Product, number>, accounts: Account[]): Node[] {
  const of = (p: Product) => accounts.filter((a) => a.product === p)
  const funds = PRODUCTS.filter((p) => p.startsWith("RD ") && products[p] > 0).map((p) => {
    const holdings = of(p).flatMap(holdingsOf)
    return { key: p, label: p.replace("RD ", ""), v: products[p], detail: holdings.length ? <FundDetail holdings={holdings} /> : undefined }
  })
  const nodes: Node[] = []
  for (const p of PRODUCTS) {
    // The four reksadana types sit together in PRODUCTS, so the group takes the place of the first one.
    if (p === "RD Pasar Uang" && funds.length) nodes.push({ key: "Reksadana", label: "Reksadana", v: funds.reduce((s, n) => s + n.v, 0), children: funds })
    if (p.startsWith("RD ") || !(products[p] > 0)) continue
    nodes.push({ key: p, label: productLabel(p), v: products[p], detail: detailOf(of(p)) })
  }
  return nodes
}

function Composition({ products, total, accounts }: { products: Record<Product, number>; total: number; accounts: Account[] }) {
  const [mode, setMode] = useState<"bar" | "pie">("bar")
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<string | null>(null)
  const toggle = (k: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n })
  // One fixed color per product group, so a group keeps its color for every customer. Seven groups fit the eight colors.
  const slices = groupSlices(products)

  // Behaviour: a row that folds toggles with a click or Enter/Space on its button. Each level indents 24px (16px below 28rem),
  // the chevron width plus its gap, so a child label starts under its parent label. A detail table starts under the label
  // of its row and takes its width from the container (cqw), so a wide detail scrolls on its own and never stretches this
  // table. Below 24rem the share moves under the balance.
  const render = (n: Node, level: number): ReactNode => {
    const isOpen = open.has(n.key)
    const folds = !!(n.children || n.detail)
    const indent = "pl-[calc(var(--level)*1rem)] @md:pl-[calc(var(--level)*1.5rem)]"
    const lvl = { "--level": level } as CSSProperties
    return (
      <Fragment key={n.key}>
        <tr className={cn(!(isOpen && n.detail) && "border-b border-line", folds && "hover-dim cursor-pointer")} onClick={folds ? () => toggle(n.key) : undefined}>
          <td className="py-3">
            <div className={cn("flex items-start gap-2", indent)} style={lvl}>
              {folds ? (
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
                  {n.label}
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
        {isOpen && n.detail && (
          <tr className="border-b border-line">
            <td colSpan={4} className="pb-3">
              <div className="ml-[calc(var(--level)*1rem+1.5rem)] w-[calc(100cqw-var(--level)*1rem-1.5rem)] @md:ml-[calc(var(--level)*1.5rem+1.5rem)] @md:w-[calc(100cqw-var(--level)*1.5rem-1.5rem)]" style={lvl}>
                <ScrollBox label={`Rincian ${typeof n.label === "string" ? n.label : ""}`}>{n.detail}</ScrollBox>
              </div>
            </td>
          </tr>
        )}
      </Fragment>
    )
  }

  return (
    <section className="@container flex min-w-0 flex-col gap-3">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="heading-3 flex items-center gap-1">
          Komposisi produk
          <InfoTip label="Rincian reksadana dan obligasi">
            <p>Buka Reksadana, Obligasi, BRIDS - Stock, atau Bancassurance untuk melihat rinciannya. Nama reksa dana, manajer investasi, seri SBN, kupon, dan kode saham sesuai produk yang dipasarkan BRI. BRIDS - Stock adalah saham yang dibeli nasabah melalui BRI Danareksa Sekuritas. Unit, NAB beli dan terkini, PNL, harga, nomor polis, dan nominal merupakan angka ilustratif.</p>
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
  const [period, setPeriod] = useState<Period>("YTD")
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
          ...([
            ["Total dana kelolaan", s.total],
            ["Dana pihak ketiga", s.dpk],
            ["Investasi", s.investasi],
          ] as const).map(([label, v]) => ({ label, value: rp(v), full: rpFull(v) })),
          revenueKpi(profitability(c, period), period, setPeriod, PERIODS),
        ]}
      />

      <div className="grid gap-10">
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
