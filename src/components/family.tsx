import { useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import type { Family, Member } from "@/lib/family"
import { findCustomer, isMinor, isStale } from "@/lib/family"
import { maskCif, rp, rpFull } from "@/lib/format"
import { cn } from "@/lib/cn"
import { CpsView } from "./CpsView"
import { Button, Chip, InfoTip, Money, Peek, SegmentChip, StatusChip, useToast } from "./ui"

export const relationLabel = (m: Member) => m.label

export function SummaryStrip({ family: f }: { family: Family }) {
  const others = f.members.length - 1
  const seg = (s: string) => f.members.filter((m) => m.customer.segment === s).length
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      <div>
        <dt className="flex items-center gap-1 text-sm text-quiet">
          Anggota keluarga terhubung
          <InfoTip label="Anggota keluarga terhubung">
            <p>Data mencakup anggota dalam satu KK yang telah menjadi nasabah BRI pada segmen Private, Prioritas, dan Non LNP.</p>
            {f.pendingCount > 0 && <p>{f.pendingCount} hubungan keluarga masih dalam proses verifikasi dan belum ditampilkan.</p>}
            <p>Setiap akses ke data keluarga tercatat dalam log sistem.</p>
          </InfoTip>
        </dt>
        <dd className="mt-1 text-xl font-semibold">
          <span className="num">{others}</span> anggota <span className="text-base font-normal text-quiet">· {f.members.length} orang termasuk UBO</span>
        </dd>
      </div>
      <div>
        <dt className="text-sm text-quiet">Sebaran segmen</dt>
        <dd className="num mt-2 flex gap-2">
          {seg("Private") > 0 && <Chip tone="gold">{seg("Private")} Private</Chip>}
          {seg("Prioritas") > 0 && <Chip tone="blue">{seg("Prioritas")} Prioritas</Chip>}
          {seg("Non LNP") > 0 && <Chip>{seg("Non LNP")} Non LNP</Chip>}
        </dd>
      </div>
      <div>
        <dt className="text-sm text-quiet">Total dana keluarga</dt>
        <dd className="mt-1 text-xl font-semibold">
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
        "group flex w-full flex-col gap-1.5 rounded-md border bg-card px-4 py-3 text-left transition-[background-color,border-color,box-shadow,translate] duration-150 hover:-translate-y-0.5 hover:border-accent hover:bg-accent-soft/50 hover:shadow-card focus-visible:bg-accent-soft/50 motion-reduce:hover:translate-y-0",
        anchor ? "border-navy" : "border-line",
        highlight && "ring-2 ring-accent ring-offset-2 ring-offset-card",
      )}
    >
      <span className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <span className="min-w-0 text-base font-semibold break-words">{c.name}</span>
        {anchor ? <Chip tone="navy">UBO</Chip> : <Chip tone="outline" className="transition-colors duration-150 group-hover:text-accent group-hover:ring-accent group-focus-visible:text-accent group-focus-visible:ring-accent">{m.label}</Chip>}
      </span>
      <span className="text-lg leading-tight font-semibold">
        <Money value={rp(m.total)} full={rpFull(m.total)} />
      </span>
      <span className="mt-0.5 flex flex-wrap gap-2">
        <SegmentChip segment={c.segment} />
        {c.status !== "Aktif" && <StatusChip status={c.status} />}
        {isMinor(c) && <Chip tone="warn">Di bawah umur</Chip>}
        {isStale(c) && <Chip tone="warn" wrap>Data belum diperbarui</Chip>}
        {highlight && <Chip tone="blue">Dicari</Chip>}
      </span>
      {guardian && <span className="text-xs text-quiet">Wali: {guardian.name}</span>}
    </button>
  )
}

const RELATION_ORDER = ["Pasangan", "Anak", "Orang tua", "Saudara", "Lainnya"] as const

/**
 * Anchor on top, one column per relation below, members stacked in their column.
 * Columns are at most 15rem and shrink to fit. A relation with more than two people gets two sub-columns
 * when its column is wide enough, so 1 or 9 members keep the same proportions (max 10 people per KK).
 * Each card names its exact role (Istri, Putra, Ibu, Kakak…) in its top-right chip.
 */
export function FamilyTree({ family: f, highlight, onOpen }: { family: Family; highlight?: string; onOpen: (i: number) => void }) {
  const anchor = f.members[0]
  const columns = RELATION_ORDER.map((r) => ({
    relation: r,
    people: f.members.map((m, i) => ({ m, i })).filter(({ m }) => m.relation === r),
  })).filter((c) => c.people.length)
  const last = columns.length - 1
  return (
    <div className="flex flex-col items-center">
      <div className="w-72">
        <Node m={anchor} anchor highlight={highlight === anchor.customer.cif} onOpen={() => onOpen(0)} />
      </div>
      <span className="h-6 w-px bg-field" aria-hidden />
      <ul
        className="grid w-full justify-center gap-6"
        style={{ gridTemplateColumns: columns.map((c) => `minmax(0, ${c.people.length > 2 ? 30 : 15}rem)`).join(" ") }}
      >
        {columns.map((col, ci) => (
          <li key={col.relation} className="@container relative flex min-w-0 flex-col gap-3 pt-6">
            {/* bus: from this column's center to its neighbours, bridging half the gap on each side */}
            {columns.length > 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-0 h-px bg-field",
                  ci === 0 ? "left-1/2" : "-left-3",
                  ci === last ? "right-1/2" : "-right-3",
                )}
              />
            )}
            <span aria-hidden className="absolute top-0 left-1/2 h-6 w-px bg-field" />
            <div className={cn("grid gap-3", col.people.length > 2 && "@min-[26rem]:grid-cols-2")}>
              {col.people.map(({ m, i }) => (
                <Node key={m.customer.cif} m={m} highlight={highlight === m.customer.cif} onOpen={() => onOpen(i)} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MemberTable({ family: f, highlight, onOpen }: { family: Family; highlight?: string; onOpen: (i: number) => void }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-line text-left text-quiet">
          <th className="py-2 font-normal">Nama</th>
          <th className="py-2 font-normal">Relasi</th>
          <th className="py-2 font-normal">CIF</th>
          <th className="py-2 font-normal">Segmen</th>
          <th className="py-2 font-normal">Status</th>
          <th className="hidden py-2 font-normal 2xl:table-cell">PB/RM anggota</th>
          <th className="py-2 text-right font-normal">Total dana</th>
          <th className="py-2 text-right font-normal">FBI YTD</th>
          <th className="py-2">
            <span className="sr-only">Aksi</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {f.members.map((m, i) => {
          const c = m.customer
          return (
            <tr key={c.cif} className={cn("border-b border-line last:border-0", highlight === c.cif && "bg-accent-soft")}>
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
              <td className="py-3 text-right whitespace-nowrap"><Money value={rp(c.fbiYtd)} full={rpFull(c.fbiYtd)} /></td>
              <td className="py-3 text-right">
                <Button variant="ghost" size="sm" className="whitespace-nowrap" onClick={() => onOpen(i)}>
                  Lihat CPS
                </Button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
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
      <h3 className="text-lg font-semibold">{title}</h3>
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
          <div className="flex items-center gap-3 border-b border-line px-8 py-5">
            <div className="flex-1">
              <p className="text-sm text-quiet">{relationLabel(m)}</p>
              <h2 id="drawer-title" tabIndex={-1} autoFocus className="text-xl font-semibold outline-none">CPS {m.customer.name}</h2>
            </div>
            <span className="num text-sm text-quiet">{index! + 1} dari {n}</span>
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
          <div className="flex-1 overflow-y-auto overscroll-contain px-8 py-6">
            <CpsView key={m.customer.cif} customer={m.customer} />
          </div>
        </div>
      )}
    </dialog>
  )
}
