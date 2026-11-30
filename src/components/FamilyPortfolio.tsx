import { Printer } from "lucide-react"
import type { Family } from "@/lib/family"
import { byProduct, groupOf, INVESTMENT_PRODUCTS, offers, PRODUCT_GROUPS, PRODUCTS, type ProductGroup } from "@/lib/family"
import { date, pct, rp, rpFull, shortName } from "@/lib/format"
import { productLabel } from "./CpsView"
import { ShareChart } from "./charts"
import { Button, Chip, InfoTip, Kpis, Money, statusLabel } from "./ui"

const groupTotals = (p: ReturnType<typeof byProduct>) => {
  const out = Object.fromEntries(PRODUCT_GROUPS.map((g) => [g, 0])) as Record<ProductGroup, number>
  for (const k of PRODUCTS) out[groupOf(k)] += p[k]
  return out
}

export function FamilyPortfolio({ family: f }: { family: Family }) {
  const n = f.members.length
  const fam = groupTotals(f.products)
  const perMember = f.members.map((m) => groupTotals(byProduct(m.customer.accounts)))
  // Matrix rows add up the members as they are. The joint account is taken off once, on its own line.
  const gross = groupTotals(byProduct(f.members.flatMap((m) => m.customer.accounts)))
  const duplicates = f.jointDuplicates.reduce((s, d) => s + d.duplicateIDR, 0)

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-start gap-8">
        <Kpis
          className="flex-1 lg:grid-cols-5"
          items={[
            { label: "Total dana keluarga", value: rp(f.total), full: rpFull(f.total) },
            { label: "Jumlah anggota", value: `${n} orang`, full: `${n - 1} anggota dan UBO` },
            { label: "Rata-rata per anggota", value: rp(f.total / n), full: rpFull(Math.round(f.total / n)) },
            { label: "Kontribusi UBO", value: pct(f.members[0].total / f.sumOfMemberTotals), full: `${rpFull(f.members[0].total)} dari ${rpFull(f.sumOfMemberTotals)} sebelum pengurangan rekening gabungan` },
            { label: "FBI YTD keluarga", value: rp(f.fbiYtd), full: rpFull(f.fbiYtd) },
          ]}
        />
        <Button className="no-print" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> Cetak
        </Button>
        <p className="hidden w-full text-sm print:block">
          Prototype, data fiktif · Posisi data CPS {date(f.anchor.cpsAsOf)} · Family Link diperbarui {date(f.link.refreshedAt)}
        </p>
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

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="mb-2 text-left text-sm font-semibold">Matriks konsolidasi</caption>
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
      </div>

      <Offers family={f} />
    </div>
  )
}

/** FR-45, investment products only: one row per member, one column per product, so every row lines up. */
function Offers({ family: f }: { family: Family }) {
  const list = offers(f)
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-1 text-sm font-semibold">
        Peluang penawaran produk investasi
        <InfoTip label="Peluang penawaran produk investasi">
          <p>Produk reksadana dan obligasi yang belum dimiliki setiap anggota. Bersifat indikatif dan perlu disesuaikan dengan profil risiko nasabah.</p>
        </InfoTip>
      </h3>
      {list.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-quiet">
                <th className="py-2 font-normal">Anggota</th>
                {INVESTMENT_PRODUCTS.map((p) => (
                  <th key={p} className="py-2 text-center font-normal">{productLabel(p)}</th>
                ))}
                <th className="py-2 font-normal">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.member.customer.cif} className="border-b border-line last:border-0">
                  <td className="py-3 font-semibold whitespace-nowrap">{shortName(o.member.customer.name)}</td>
                  {INVESTMENT_PRODUCTS.map((p) => (
                    <td key={p} className="py-3 text-center">
                      {o.missing.includes(p) ? <Chip tone="blue">Peluang</Chip> : <span className="text-quiet">Dimiliki</span>}
                    </td>
                  ))}
                  <td className="py-3 text-warn">{o.needsGuardian ? "Memerlukan persetujuan wali" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm">Seluruh anggota telah memiliki produk reksadana dan obligasi.</p>
      )}
    </section>
  )
}
