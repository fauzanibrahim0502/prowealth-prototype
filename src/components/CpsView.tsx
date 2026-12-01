import { useState } from "react"
import { Fragment } from "react"
import { ChevronDown } from "lucide-react"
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

/** Fund-level holdings behind one reksadana row. Names and managers are real, figures are illustrative. */
function FundDetail({ holdings }: { holdings: Holding[] }) {
  return (
    <table className="w-full min-w-lg table-fixed text-sm">
      <Cols widths={[37, 18, 13, 14, 18]} />
      <thead>
        <tr className="border-b border-line text-left text-quiet">
          <th className="py-2 font-normal">
            <span className="flex items-center gap-1">
              Reksa dana
              <InfoTip label="Rincian reksa dana">
                <p>Nama produk dan manajer investasi sesuai produk yang dipasarkan BRI. NAB per unit dan imbal hasil merupakan angka ilustratif untuk simulasi.</p>
              </InfoTip>
            </span>
          </th>
          <th className="py-2 text-right font-normal">Unit</th>
          <th className="py-2 text-right font-normal">NAB/unit</th>
          <th className="py-2 text-right font-normal">Nilai</th>
          <th className="py-2 text-right font-normal whitespace-nowrap">Imbal hasil 1 th</th>
        </tr>
      </thead>
      <tbody>
        {holdings.map((h) => (
          <tr key={h.fund.name} className="border-b border-line last:border-0">
            <td className="py-2">
              <span className="block font-semibold">{h.fund.name}</span>
              <span className="block text-xs text-quiet">{h.fund.manager}</span>
            </td>
            <td className="num py-2 text-right">{unitFmt.format(h.units)}</td>
            <td className="num py-2 text-right">{unitFmt.format(h.fund.nav)}</td>
            <td className="py-2 text-right font-semibold whitespace-nowrap"><Money value={rp(h.value)} full={rpFull(h.value)} /></td>
            <td className="num py-2 text-right text-ok">{pct(h.fund.return1y)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Fixed proportional columns, so detail tables keep even gaps whatever the content. */
const Cols = ({ widths }: { widths: number[] }) => (
  <colgroup>
    {widths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}
  </colgroup>
)

const couponFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Bond series behind the Obligasi row. Series and coupons are real 2026 SBN ritel, holdings are illustrative. */
function BondDetail({ bonds }: { bonds: BondHolding[] }) {
  return (
    <table className="w-full min-w-lg table-fixed text-sm">
      <Cols widths={[46, 16, 18, 20]} />
      <thead>
        <tr className="border-b border-line text-left text-quiet">
          <th className="py-2 font-normal">
            <span className="flex items-center gap-1">
              Seri
              <InfoTip label="Rincian obligasi">
                <p>Seri dan kupon sesuai SBN ritel 2026 yang dipasarkan BRI melalui BRImo, SBN Online, dan unit kerja. Kepemilikan dan nominal merupakan angka ilustratif untuk simulasi.</p>
                <p>Kupon seri mengambang adalah kupon minimal saat penerbitan. Bulan jatuh tempo merupakan perkiraan.</p>
              </InfoTip>
            </span>
          </th>
          <th className="py-2 text-right font-normal">Kupon</th>
          <th className="py-2 text-right font-normal whitespace-nowrap">Jatuh tempo</th>
          <th className="py-2 text-right font-normal">Nominal</th>
        </tr>
      </thead>
      <tbody>
        {bonds.map((b) => (
          <tr key={b.bond.series} className="border-b border-line last:border-0">
            <td className="py-2">
              <span className="block font-semibold">{b.bond.series}</span>
              <Chip tone={b.bond.tradable ? "blue" : "slate"} className="mt-1">{b.bond.tradable ? "Tradeable" : "Non-tradeable"}</Chip>
            </td>
            <td className="num py-2 text-right">{couponFmt.format(b.bond.coupon * 100)}%</td>
            <td className="num py-2 text-right whitespace-nowrap">{b.bond.maturity}</td>
            <td className="py-2 text-right font-semibold whitespace-nowrap"><Money value={rp(b.nominal)} full={rpFull(b.nominal)} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Composition({ products, total, accounts }: { products: Record<Product, number>; total: number; accounts: Account[] }) {
  const [mode, setMode] = useState<"bar" | "pie">("bar")
  // Only reksadana and obligasi rows open; savings, current accounts and deposits have no detail.
  const [open, setOpen] = useState<Product | null>(null)
  const of = (p: Product) => accounts.filter((a) => a.product === p)
  const detail = (p: Product) => {
    const funds = of(p).flatMap(holdingsOf)
    if (funds.length) return <FundDetail holdings={funds} />
    const bonds = of(p).flatMap(bondsOf)
    return bonds.length ? <BondDetail bonds={bonds} /> : null
  }
  const canOpen = (p: Product) => detail(p) !== null
  const toggle = (p: Product) => canOpen(p) && setOpen(open === p ? null : p)
  const [active, setActive] = useState<string | null>(null)
  const rows = PRODUCTS.filter((p) => products[p] > 0).map((p) => ({ p, v: products[p] }))
  // One fixed color per product, so a product keeps its color for every customer.
  const slices = rows.map(({ p, v }) => ({ key: p, label: productLabel(p), v, color: CATEGORICAL[PRODUCTS.indexOf(p)] }))
  return (
    <section className="@container flex min-w-0 flex-col gap-3">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="heading-3">Komposisi produk</h3>
        <ModeSwitch mode={mode} setMode={setMode} label="Tampilan komposisi" />
      </div>
      {mode === "bar" ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-quiet">
              <th className="py-2 font-normal">Produk</th>
              <th className="py-2 text-right font-normal">Saldo</th>
              <th className="w-16 py-2 text-right font-normal">Porsi</th>
              <th className="hidden w-1/3 py-2 font-normal @md:table-cell">
                <span className="sr-only">Grafik porsi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ p, v }) => (
              <Fragment key={p}>
                <tr className={cn(open !== p && "border-b border-line", canOpen(p) && "cursor-pointer")} onClick={() => toggle(p)}>
                  <td className="py-3">
                    {canOpen(p) ? (
                      <button
                        aria-expanded={open === p}
                        onClick={(e) => { e.stopPropagation(); toggle(p) }}
                        className="inline-flex items-center gap-1 rounded-sm text-left font-semibold text-accent hover:text-accent-hover"
                      >
                        {productLabel(p)}
                        <ChevronDown className={cn("size-4 transition-transform duration-150", open === p && "rotate-180")} aria-hidden />
                      </button>
                    ) : (
                      productLabel(p)
                    )}
                  </td>
                <td className="py-3 text-right font-semibold"><Money value={rp(v)} full={rpFull(v)} /></td>
                <td className="num py-3 text-right text-quiet">{pct(v / total)}</td>
                <td className="hidden py-3 @md:table-cell"><Bar share={v / total} /></td>
                </tr>
                {open === p && (
                  <tr className="border-b border-line">
                    <td colSpan={4} className="pb-4">
                      <ScrollBox label="Rincian produk" className="border-l-2 border-accent pl-4">
                        {detail(p)}
                      </ScrollBox>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex flex-col items-center gap-6 py-2 @md:flex-row">
          <Donut rows={slices} total={total} active={active} setActive={setActive} onPick={(k) => toggle(k as Product)} />
          <Legend
            rows={slices}
            total={total}
            active={active}
            setActive={setActive}
            onPick={(k) => toggle(k as Product)}
            canOpen={(k) => canOpen(k as Product)}
            open={open}
          />
        </div>
      )}
      {mode === "pie" && open && (
        <ScrollBox label="Rincian produk" className="border-l-2 border-accent pl-4">
          <h4 className="heading-3 mb-1">{productLabel(open)}</h4>
          {detail(open)}
        </ScrollBox>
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
