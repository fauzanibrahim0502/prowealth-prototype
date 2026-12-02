import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import type { Family, Member } from "@/lib/family"
import type { Relation } from "@/data/types"
import { findCustomer, isMinor, isStale, profitability } from "@/lib/family"
import { maskCif, pct, rp, rpFull } from "@/lib/format"

/** A negative amount gets a real minus sign in front of "Rp". */
const signed = (v: number, fmt = rp) => (v < 0 ? `−${fmt(-v)}` : fmt(v))
import { cn } from "@/lib/cn"
import { CpsView } from "./CpsView"
import { ScrollBox, Button, Chip, DetailPopover, InfoTip, Money, Peek, SegmentChip, StatusChip, useToast } from "./ui"

export const relationLabel = (m: Member) => m.label

export function SummaryStrip({ family: f }: { family: Family }) {
  const others = f.members.length - 1
  const seg = (s: string) => f.members.filter((m) => m.customer.segment === s).length
  return (
    // Same row as the KPI strip on the other tabs: stacked on phones, three columns with hairline dividers from 768px.
    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-3">
      <div className="min-w-0">
        <dt className="flex h-6 items-center gap-1 text-sm text-quiet">
          Anggota keluarga terhubung
          <InfoTip label="Anggota keluarga terhubung">
            <p>Data mencakup anggota dalam satu KK yang telah menjadi nasabah BRI pada segmen Private, Prioritas, dan Non LNP.</p>
            {f.pendingCount > 0 && <p>{f.pendingCount} hubungan keluarga masih dalam proses verifikasi dan belum ditampilkan.</p>}
            <p>Setiap akses ke data keluarga tercatat dalam log sistem.</p>
          </InfoTip>
        </dt>
        <dd className="mt-1 flex min-h-8 flex-wrap items-baseline gap-x-1 text-2xl font-semibold tracking-tight">
          <span className="num">{others}</span> anggota <span className="text-base font-normal tracking-normal text-quiet">· {f.members.length} orang termasuk UBO</span>
        </dd>
      </div>
      <div className="min-w-0 md:border-l md:border-line md:pl-6">
        <dt className="flex h-6 items-center text-sm text-quiet">Sebaran segmen</dt>
        <dd className="num mt-1 flex min-h-8 flex-wrap items-center gap-2">
          {seg("Private") > 0 && <Chip tone="gold">{seg("Private")} Private</Chip>}
          {seg("Prioritas") > 0 && <Chip tone="blue">{seg("Prioritas")} Prioritas</Chip>}
          {seg("Non LNP") > 0 && <Chip>{seg("Non LNP")} Non LNP</Chip>}
        </dd>
      </div>
      <div className="min-w-0 md:border-l md:border-line md:pl-6">
        <dt className="flex h-6 items-center text-sm text-quiet">Total dana keluarga</dt>
        <dd className="mt-1 flex min-h-8 items-center text-2xl font-semibold tracking-tight">
          <Money value={rp(f.total)} full={rpFull(f.total)} />
        </dd>
      </div>
    </dl>
  )
}

function Node({ m, highlight, onOpen, anchor }: { m: Member; highlight?: boolean; onOpen: () => void; anchor?: boolean }) {
  const c = m.customer
  const guardian = c.guardianCif ? findCustomer(c.guardianCif) : undefined
  return (
    <button
      onClick={onOpen}
      className={cn(
        "group flex w-full flex-col gap-1.5 rounded-md border bg-card px-4 py-3 text-left transition-[background-color,border-color,box-shadow,translate] duration-150 hover-dim hover:-translate-y-0.5 hover:shadow-card motion-reduce:hover:translate-y-0",
        anchor ? "border-navy" : "border-line",
        highlight && "ring-2 ring-accent ring-offset-2 ring-offset-card",
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-base font-semibold break-words">{c.name}</span>
        {anchor ? <Chip tone="navy" className="shrink-0">UBO</Chip> : <Chip tone="outline" className="shrink-0 transition-colors duration-150">{m.label}</Chip>}
      </span>
      <span className="text-lg leading-tight font-semibold">
        <Money value={rp(m.total)} full={rpFull(m.total)} />
      </span>
      <span className="mt-0.5 flex flex-wrap gap-2">
        <SegmentChip segment={c.segment} />
        {c.status !== "Aktif" && <StatusChip status={c.status} />}
        {isMinor(c) && <Chip tone="warn">Di bawah umur</Chip>}
        {isStale(c) && <Chip tone="warn">Belum diperbarui</Chip>}
        {highlight && <Chip tone="blue">Dicari</Chip>}
      </span>
      {guardian && <span className="text-xs text-quiet">Wali: {guardian.name}</span>}
    </button>
  )
}

const RELATION_ORDER = ["Pasangan", "Anak", "Orang tua", "Saudara", "Lainnya"] as const
const CARD_MIN = 200 // px, smallest card that still fits a long name next to its relation chip
const CARD_MAX = 240 // px, so a small family does not stretch into wide empty cards
const GAP = 12
const ROW_GAP = 20
const RAIL = 20 // px gutter on the left for the rail that joins wrapped rows

/** Cards per row and card width for the measured width. Rows are balanced, so the last row is never a lone card. */
function useLayout(n: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState({ perRow: n, card: CARD_MAX })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      const oneRow = n * CARD_MIN + (n - 1) * GAP <= w
      const room = oneRow ? w : w - RAIL
      const fit = Math.max(1, Math.floor((room + GAP) / (CARD_MIN + GAP)))
      const perRow = Math.ceil(n / Math.ceil(n / Math.min(fit, n)))
      const card = Math.min(CARD_MAX, Math.floor((room - (perRow - 1) * GAP) / perRow))
      setLayout({ perRow, card })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [n])
  return { ref, ...layout }
}

/**
 * UBO on top with a stem into the first row's line. Each card hangs from its row's line by a short tick.
 * Wrapped rows join the first through a rail on the left. The block is centred under the UBO.
 * Members are ordered by relation, and each card names its exact role in its chip (max 10 people per KK).
 */
export function FamilyTree({ family: f, highlight, onOpen }: { family: Family; highlight?: string; onOpen: (i: number) => void }) {
  const anchor = f.members[0]
  const members = f.members
    .map((m, i) => ({ m, i }))
    .slice(1)
    .sort((a, b) => RELATION_ORDER.indexOf(a.m.relation as Relation) - RELATION_ORDER.indexOf(b.m.relation as Relation) || a.i - b.i)
  const { ref, perRow, card } = useLayout(members.length)
  const rows = Array.from({ length: Math.ceil(members.length / perRow) }, (_, r) => members.slice(r * perRow, (r + 1) * perRow))
  const wrapped = rows.length > 1
  const rail = wrapped ? RAIL : 0
  const centre = (k: number) => rail + k * (card + GAP) + card / 2 // x of card k inside the block
  const line = "bg-field"

  return (
    <div className="flex flex-col items-center">
      <div className="w-full max-w-72">
        <Node m={anchor} anchor highlight={highlight === anchor.customer.cif} onOpen={() => onOpen(0)} />
      </div>
      {/* stem: positioned like the card ticks (left 50%), so the joint has no half-pixel break */}
      <span className="relative h-5 w-full" aria-hidden>
        <span className={cn("absolute inset-y-0 left-1/2 w-px", line)} />
      </span>
      <div ref={ref} className="flex w-full justify-center">
        <ul className="flex flex-col" style={{ gap: ROW_GAP, width: rail + perRow * card + (perRow - 1) * GAP }}>
          {rows.map((row, r) => (
            <li key={r} className="relative flex pt-4" style={{ gap: GAP, paddingLeft: rail }}>
              {/* row line: from the rail (or the first card) to the last card in the row */}
              <span
                aria-hidden
                className={cn("absolute top-0 h-px", line)}
                style={{ left: wrapped ? 0 : centre(0), width: centre(row.length - 1) - (wrapped ? 0 : centre(0)) }}
              />
              {/* rail down to the next row's line */}
              {wrapped && r < rows.length - 1 && (
                <span aria-hidden className={cn("absolute top-0 left-0 w-px", line)} style={{ bottom: -ROW_GAP }} />
              )}
              {row.map(({ m, i }) => (
                <div key={m.customer.cif} className="relative flex" style={{ width: card }}>
                  <span aria-hidden className={cn("absolute -top-4 left-1/2 h-4 w-px", line)} />
                  <Node m={m} highlight={highlight === m.customer.cif} onOpen={() => onOpen(i)} />
                </div>
              ))}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** The parts of one figure, then its total under a hairline. */
function Breakdown({ parts, total }: { parts: [string, number][]; total: number }) {
  const line = (label: string, v: number) => (
    <div className="flex justify-between gap-4">
      <span>{label}</span>
      <span className="num whitespace-nowrap">{rpFull(v)}</span>
    </div>
  )
  return (
    <div className="flex flex-col gap-1">
      {parts.map(([label, v]) => <Fragment key={label}>{line(label, v)}</Fragment>)}
      <div className="mt-2 border-t border-line pt-2 font-semibold">{line("Total", total)}</div>
    </div>
  )
}

export function MemberTable({ family: f, highlight, onOpen }: { family: Family; highlight?: string; onOpen: (i: number) => void }) {
  // Total dana is the family total, which counts a joint account once. CIR comes from the totals, not an average of rows.
  const sum = f.members.map((m) => profitability(m.customer)).reduce((s, p) => ({ revenue: s.revenue + p.revenue, cost: s.cost + p.cost, cpa: s.cpa + p.cpa }), { revenue: 0, cost: 0, cpa: 0 })
  return (
    <ScrollBox label="Tabel, geser ke samping">
    <table className="sticky-first w-full text-sm whitespace-nowrap">
      <thead>
        <tr className="border-b border-line text-left text-quiet">
          <th className="py-2 font-normal">Nama</th>
          <th className="py-2 font-normal">Relasi</th>
          <th className="py-2 font-normal">CIF</th>
          <th className="py-2 font-normal">Segmen</th>
          <th className="py-2 font-normal">Status</th>
          <th className="hidden py-2 font-normal 2xl:table-cell">PB/RM anggota</th>
          <th className="py-2 text-right font-normal">Total dana</th>
          <th className="py-2 text-right font-normal">
            <span className="inline-flex items-center gap-1">
              Revenue YTD
              <InfoTip label="Revenue, cost, CPA, dan CIR">
                <ul className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  {[
                    ["Revenue", "FBI + liability spread"],
                    ["Cost", "Golden Bird, lounge, event"],
                    ["CPA", "revenue − cost"],
                    ["CIR", "(revenue − CPA) / revenue"],
                  ].map(([k, v]) => (
                    <li key={k} className="contents">
                      <span>{k}:</span>
                      <span>{v}</span>
                    </li>
                  ))}
                </ul>
                <p className="opacity-70">Angka ilustratif.</p>
              </InfoTip>
            </span>
          </th>
          <th className="py-2 text-right font-normal">Cost</th>
          <th className="py-2 text-right font-normal">CPA</th>
          <th className="py-2 text-right font-normal">CIR</th>
          <th className="py-2">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {f.members.map((m, i) => {
          const c = m.customer
          const p = profitability(c)
          return (
            <tr key={c.cif} data-highlight={highlight === c.cif || undefined} className={cn("border-b border-line last:border-0", highlight === c.cif && "bg-accent-soft")}>
              <td className="py-3">
                <span className="block font-semibold">{c.name}</span>
                {(isMinor(c) || isStale(c)) && (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {isMinor(c) && <Chip tone="warn">Di bawah umur</Chip>}
                    {isStale(c) && <Chip tone="warn">Data belum diperbarui</Chip>}
                  </span>
                )}
              </td>
              <td className="py-3">{relationLabel(m)}</td>
              <td className="py-3 text-quiet"><Peek masked={maskCif(c.cif)} full={c.cif} label={`CIF ${c.name}`} /></td>
              <td className="py-3"><SegmentChip segment={c.segment} /></td>
              <td className="py-3"><StatusChip status={c.status} /></td>
              <td className="hidden py-3 text-quiet 2xl:table-cell">{c.pb}</td>
              <td className="py-3 text-right font-semibold whitespace-nowrap"><Money value={rp(m.total)} full={rpFull(m.total)} /></td>
              <td className="py-3 text-right whitespace-nowrap">
                <DetailPopover title="Revenue YTD" label={`Rincian revenue ${c.name}, ${rpFull(p.revenue)}`} value={rp(p.revenue)}>
                  <Breakdown parts={[["FBI", p.fbi], ["Liability spread", p.spread]]} total={p.revenue} />
                </DetailPopover>
              </td>
              <td className="py-3 text-right whitespace-nowrap">
                {p.cost ? (
                  <DetailPopover title="Cost YTD" label={`Rincian cost ${c.name}, ${rpFull(p.cost)}`} value={rp(p.cost)}>
                    <Breakdown parts={p.costs.map((x) => [`${x.item} (${x.uses}×)`, x.amount])} total={p.cost} />
                  </DetailPopover>
                ) : (
                  <span className="num">Rp0</span>
                )}
              </td>
              <td className="py-3 text-right font-semibold whitespace-nowrap"><Money value={signed(p.cpa)} full={signed(p.cpa, rpFull)} /></td>
              <td className="num py-3 text-right">{p.cir === null ? <span className="text-quiet">–</span> : pct(p.cir)}</td>
              <td className="py-3 text-right">
                <Button variant="ghost" size="sm" className="whitespace-nowrap" onClick={() => onOpen(i)}>
                  Lihat CPS
                </Button>
              </td>
            </tr>
          )
        })}
      </tbody>
      <tfoot>
        <tr className="border-t-2 border-text font-semibold">
          <td className="py-3">Total</td>
          <td colSpan={4} />
          <td className="hidden 2xl:table-cell" />
          <td className="py-3 text-right whitespace-nowrap"><Money value={rp(f.total)} full={rpFull(f.total)} /></td>
          <td className="py-3 text-right whitespace-nowrap"><Money value={rp(sum.revenue)} full={rpFull(sum.revenue)} /></td>
          <td className="py-3 text-right whitespace-nowrap"><Money value={rp(sum.cost)} full={rpFull(sum.cost)} /></td>
          <td className="py-3 text-right whitespace-nowrap"><Money value={signed(sum.cpa)} full={signed(sum.cpa, rpFull)} /></td>
          <td className="num py-3 text-right">{sum.revenue ? pct(sum.cost / sum.revenue) : "–"}</td>
          <td />
        </tr>
      </tfoot>
    </table>
    </ScrollBox>
  )
}

export function ReportButton() {
  const toast = useToast()
  return (
    <div className="flex justify-end">
      {/* FR-56: mock only, no ticket is created. */}
      <Button size="sm" className="no-print" onClick={() => toast("Laporan diteruskan ke Tim Data WMG untuk ditindaklanjuti (simulasi)")}>
        Laporkan data keliru
      </Button>
    </div>
  )
}

const empty = {
  alone: [
    "Belum ada anggota keluarga lain yang tercatat sebagai nasabah BRI",
    "Nasabah ini merupakan satu-satunya nasabah BRI dalam KK tersebut. Portofolio individu tetap tersedia pada tab CPS.",
  ],
  "pending-only": [
    "Hubungan keluarga sedang dalam proses verifikasi",
    "Tim Data WMG dan Compliance sedang memverifikasi hubungan keluarga ini. Anggota keluarga akan ditampilkan setelah verifikasi selesai.",
  ],
  "no-consent": [
    "Persetujuan nasabah untuk menampilkan data keluarga belum tersedia",
    "Data keluarga akan ditampilkan setelah UBO memberikan persetujuan. Portofolio UBO tetap tersedia pada tab CPS.",
  ],
} as const

export function EmptyFamily({ state }: { state: keyof typeof empty }) {
  const [title, body] = empty[state]
  return (
    <div className="rounded-md bg-sunken px-8 py-10">
      <h3 className="heading-3">{title}</h3>
      <p className="mt-2 max-w-prose text-quiet">{body}</p>
    </div>
  )
}

/** Native dialog drawer with previous and next member. */
export function MemberDrawer({ family: f, index, onChange }: { family: Family; index: number | null; onChange: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (index !== null && !d.open) d.showModal()
    if (index === null && d.open) d.close()
  }, [index])
  const m = index !== null ? f.members[index] : undefined
  const n = f.members.length
  return (
    // One-off width: 56rem, or the whole screen when it is narrower.
    <dialog
      ref={ref}
      onClose={() => onChange(null)}
      onClick={(e) => e.target === ref.current && onChange(null)}
      aria-labelledby="drawer-title"
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(56rem,100vw)] max-w-none bg-card text-text shadow-drawer backdrop:bg-scrim"
    >
      {m && (
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-1 border-b border-line px-4 py-4 sm:gap-3 sm:px-8 sm:py-5">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-quiet">{relationLabel(m)}</p>
              <h2 id="drawer-title" tabIndex={-1} autoFocus className="heading-3 outline-none">CPS {m.customer.name}</h2>
            </div>
            <span className="num hidden text-sm text-quiet sm:inline">{index! + 1} dari {n}</span>
            <Button variant="quiet" size="icon" aria-label="Anggota sebelumnya" onClick={() => onChange((index! - 1 + n) % n)}>
              <ChevronLeft className="size-5" />
            </Button>
            <Button variant="quiet" size="icon" aria-label="Anggota berikutnya" onClick={() => onChange((index! + 1) % n)}>
              <ChevronRight className="size-5" />
            </Button>
            <Button variant="quiet" size="icon" aria-label="Tutup" onClick={() => onChange(null)}>
              <X className="size-5" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-6">
            <CpsView key={m.customer.cif} customer={m.customer} />
          </div>
        </div>
      )}
    </dialog>
  )
}
