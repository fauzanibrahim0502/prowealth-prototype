import { useState } from "react"
import type { Family } from "@/lib/family"
import { byProduct, groupOf, INVESTMENT_PRODUCTS, offers, PERIODS, PRODUCT_GROUPS, PRODUCTS, profitability, type Period, type ProductGroup } from "@/lib/family"
import { pct, rp, rpFull, shortName } from "@/lib/format"
import { productLabel } from "./CpsView"
import { ShareChart } from "./charts"
import { PrintMenu } from "./PrintReport"
import { ScrollBox, Chip, InfoTip, Kpis, Money, revenueKpi, statusLabel } from "./ui"

const groupTotals = (p: ReturnType<typeof byProduct>) => {
  const out = Object.fromEntries(PRODUCT_GROUPS.map((g) => [g, 0])) as Record<ProductGroup, number>
  for (const k of PRODUCTS) out[groupOf(k)] += p[k]
  return out
}

export function FamilyPortfolio({ family: f }: { family: Family }) {
  const n = f.members.length
  const [period, setPeriod] = useState<Period>("YTD")
  // The family revenue adds up the members, the same way as the total row of the member table.
  const familyRevenue = f.members.map((m) => profitability(m.customer, period)).reduce((s, p) => ({ fbi: s.fbi + p.fbi, spread: s.spread + p.spread, revenue: s.revenue + p.revenue }), { fbi: 0, spread: 0, revenue: 0 })
  const fam = groupTotals(f.products)
  const perMember = f.members.map((m) => groupTotals(byProduct(m.customer.accounts)))
  // Matrix rows add up the members as they are. The joint account is taken off once, on its own line.
  const gross = groupTotals(byProduct(f.members.flatMap((m) => m.customer.accounts)))
  const duplicates = f.jointDuplicates.reduce((s, d) => s + d.duplicateIDR, 0)

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-start gap-8">
        <Kpis
          className="flex-1 basis-full xl:basis-0 xl:grid-cols-5"
          divider="xl:border-l xl:border-line xl:pl-6"
          items={[
            { label: "Total dana keluarga", value: rp(f.total), full: rpFull(f.total) },
            { label: "Jumlah anggota", value: `${n} orang`, full: `${n - 1} anggota dan UBO` },
            { label: "Rata-rata per anggota", value: rp(f.total / n), full: rpFull(Math.round(f.total / n)) },
            { label: "Kontribusi UBO", value: pct(f.members[0].total / f.sumOfMemberTotals), full: `${rpFull(f.members[0].total)} dari ${rpFull(f.sumOfMemberTotals)} sebelum pengurangan rekening gabungan` },
            revenueKpi(familyRevenue, period, setPeriod, PERIODS, "Revenue keluarga"),
          ]}
        />
        <PrintMenu family={f} />
      </div>

      <div className="grid gap-10 xl:grid-cols-2">
        <ShareChart title="Komposisi per produk" rows={PRODUCT_GROUPS.map((g) => ({ key: g, label: g, v: fam[g] }))} total={f.total} />
        <ShareChart
          title={
            <>
              Komposisi per anggota
              <InfoTip label="Komposisi per anggota">
                <p>Saldo setiap anggota sebelum pengurangan rekening gabungan. Rekening gabungan antaranggota dihitung satu kali pada total dana keluarga.</p>
              </InfoTip>
            </>
          }
          rows={f.members.map((m) => ({ key: m.customer.cif, label: `${m.customer.name}${m.customer.status !== "Aktif" ? ` (${statusLabel[m.customer.status]})` : ""}`, v: m.total }))}
          total={f.sumOfMemberTotals}
        />
      </div>

      <section className="flex min-w-0 flex-col gap-3">
        <h3 className="heading-3">Matriks konsolidasi</h3>
      <ScrollBox label="Tabel, geser ke samping">
        <table className="sticky-first w-full text-sm whitespace-nowrap">
          <thead>
            <tr className="border-b border-line text-left text-quiet">
              <th className="py-2 font-normal">Produk</th>
              {f.members.map((m) => (
                <th key={m.customer.cif} className="py-2 text-right font-normal">{shortName(m.customer.name)}</th>
              ))}
              <th className="py-2 text-right font-semibold text-text">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCT_GROUPS.map((g) => (
              <tr key={g} className="border-b border-line">
                <td className="py-3">{g}</td>
                {perMember.map((pm, i) => (
                  <td key={i} className="py-3 text-right">
                    {pm[g] ? <Money value={rp(pm[g])} full={rpFull(pm[g])} /> : <span className="text-quiet">–</span>}
                  </td>
                ))}
                <td className="py-3 text-right font-semibold"><Money value={rp(gross[g])} full={rpFull(gross[g])} /></td>
              </tr>
            ))}
            <tr className="border-b border-line">
              <td className="py-3">Jumlah per anggota</td>
              {f.members.map((m) => (
                <td key={m.customer.cif} className="py-3 text-right"><Money value={rp(m.total)} full={rpFull(m.total)} /></td>
              ))}
              <td className="py-3 text-right font-semibold"><Money value={rp(f.sumOfMemberTotals)} full={rpFull(f.sumOfMemberTotals)} /></td>
            </tr>
            {duplicates > 0 && (
              <tr className="border-b border-line text-quiet">
                <td className="py-3" colSpan={n + 1}>
                  Dikurangi: rekening gabungan antaranggota yang dihitung satu kali ({f.jointDuplicates.map((d) => productLabel(d.account.product)).join(", ")})
                </td>
                <td className="py-3 text-right"><Money value={`−${rp(duplicates)}`} full={`−${rpFull(duplicates)}`} /></td>
              </tr>
            )}
            <tr className="font-semibold">
              <td className="py-3" colSpan={n + 1}>Total dana keluarga</td>
              <td className="py-3 text-right text-base"><Money value={rp(f.total)} full={rpFull(f.total)} /></td>
            </tr>
          </tbody>
        </table>
      </ScrollBox>
      </section>

      <Offers family={f} />
    </div>
  )
}

/** FR-45, investment products only: one row per member, the products to offer as chips, the ones held as quiet text. */
function Offers({ family: f }: { family: Family }) {
  const list = offers(f)
  const held = (missing: string[]) => INVESTMENT_PRODUCTS.filter((p) => !missing.includes(p)).map(productLabel).join(", ")
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h3 className="heading-3 flex items-center gap-1">
        Peluang penawaran produk investasi
        <InfoTip label="Peluang penawaran produk investasi">
          <p>Produk reksadana dan obligasi yang belum dimiliki setiap anggota. Bersifat indikatif dan perlu disesuaikan dengan profil risiko nasabah.</p>
        </InfoTip>
      </h3>
      {list.length ? (
        // Offers   Type: stack | < 768px: name, chips, held line stacked per member | 768px+: three columns with a header row
        <div className="text-sm">
          <div aria-hidden className="hidden border-b border-line py-2 text-quiet md:grid md:grid-cols-[10rem_1fr_14rem] md:gap-x-4">
            <span>Anggota</span>
            <span>Peluang penawaran</span>
            <span>Sudah dimiliki</span>
          </div>
          <ul>
            {list.map((o) => (
              <li key={o.member.customer.cif} className="grid gap-2 border-b border-line py-3 last:border-0 md:grid-cols-[10rem_1fr_14rem] md:gap-x-4">
                <div>
                  <p className="font-semibold">{shortName(o.member.customer.name)}</p>
                  {o.needsGuardian && <p className="mt-0.5 text-xs text-warn">Memerlukan persetujuan wali</p>}
                </div>
                <p className="flex flex-wrap gap-1.5">
                  <span className="sr-only">Peluang penawaran:</span>
                  {o.missing.map((p) => <Chip key={p} tone="blue">{productLabel(p)}</Chip>)}
                </p>
                <p className="text-quiet">
                  <span className="md:sr-only">Sudah dimiliki: </span>
                  {held(o.missing) || "–"}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm">Seluruh anggota telah memiliki produk reksadana dan obligasi.</p>
      )}
    </section>
  )
}
