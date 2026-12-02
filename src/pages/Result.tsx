import { useState, type KeyboardEvent, type ReactNode } from "react"
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router"
import { ArrowLeft, Check, Info } from "lucide-react"
import { buildFamily, findCustomer, isStale, lookup, LOOKUP_MESSAGES, type Family } from "@/lib/family"
import { currentData, isSimulated, setSimulated } from "@/lib/data"
import type { Consent } from "@/data/types"
import { date, maskCif, maskKK, maskPhone, phone } from "@/lib/format"
import { cn } from "@/lib/cn"
import { Page } from "@/components/AppShell"
import { CpsView } from "@/components/CpsView"
import { FamilyPortfolio } from "@/components/FamilyPortfolio"
import { EmptyFamily, ReportButton, FamilyTree, MemberDrawer, MemberTable, SummaryStrip } from "@/components/family"
import { Button, Chip, Peek, SegmentChip, Tip } from "@/components/ui"

type Tab = "cps" | "family" | "portfolio"
const TABS: Tab[] = ["cps", "family", "portfolio"]

function Tabs({ tab, setTab, count }: { tab: Tab; setTab: (t: Tab) => void; count: number }) {
  const labels: Record<Tab, ReactNode> = {
    cps: "Customer Portfolio Statement",
    family: <>Family Linked <span className="num rounded-full bg-current/10 px-2 py-0.5 text-xs">{count}</span></>,
    portfolio: "Family Portfolio",
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length]
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }
  return (
    <div className="no-print border-b border-line">
    {/* Tabs: one row that scrolls sideways when it does not fit. */}
    <div role="tablist" aria-label="Tampilan nasabah" onKeyDown={onKey} className="relative -mb-px flex gap-1 overflow-x-auto [scrollbar-width:none]">
      {TABS.map((t) => (
        <button
          key={t}
          role="tab"
          id={`tab-${t}`}
          aria-selected={tab === t}
          aria-controls="tabpanel"
          tabIndex={tab === t ? 0 : -1}
          onClick={() => setTab(t)}
          className={cn(
            "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-base font-semibold whitespace-nowrap transition-colors duration-150 sm:px-5",
            tab === t ? "border-accent text-accent" : "border-transparent text-quiet hover:text-text",
          )}
        >
          {labels[t]}
        </button>
      ))}
    </div>
    </div>
  )
}

/**
 * One labeled list with a hairline under each row. Every value line is 28px, the height of the eye button,
 * so masked numbers and plain text rows are equally tall. From 1024px the two lists share rows through subgrid,
 * so the hairlines run straight across both columns.
 */
function Fields({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  // ponytail: lg:row-span-6 fits a title plus 5 rows, change it with the row count
  return (
    <section className="min-w-0 lg:row-span-6 lg:grid lg:grid-rows-subgrid">
      <h3 className="border-b border-line pb-2 text-xs font-semibold tracking-wider text-quiet uppercase">{title}</h3>
      <dl className="text-sm lg:contents">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 border-b border-line py-2 sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-4">
            <dt className="text-quiet">{k}</dt>
            <dd className="flex min-h-7 min-w-0 items-center text-text">{v || "–"}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Identity({ f }: { f: Family }) {
  const a = f.anchor
  const consent = CONSENT[f.link.consent.status]
  // Header   Type: stack | < 640px: label above value | 640px+: label beside value | 1024px+: the two lists side by side
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="-ml-2 flex items-center gap-1">
          <Link
            to="/family-customer-view"
            aria-label="Kembali ke pencarian"
            title="Kembali ke pencarian"
            className="no-print grid size-9 shrink-0 place-items-center rounded-md text-accent hover-dim"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <h2 className="heading-1">{a.name}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentChip segment={a.segment} />
          <Tip tip="Nasabah Private dengan dana terbesar di KK ini. Dipilih otomatis oleh sistem." focusable>
            <Chip tone="navy">
              UBO <Info className="size-3" aria-hidden />
            </Chip>
          </Tip>
          {f.state === "ok" && <Chip tone="ok"><Check className="size-3" aria-hidden /> Terverifikasi</Chip>}
          {isStale(a) && <Chip tone="warn">Data belum diperbarui</Chip>}
        </div>
      </div>
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2 lg:grid-rows-[repeat(6,auto)] lg:gap-y-0">
        <Fields
          title="Data nasabah"
          rows={[
            ["CIF", <Peek masked={maskCif(a.cif)} full={a.cif} label="CIF" />],
            ["NIK", <Peek masked={maskKK(a.nik)} full={a.nik} label="NIK" />],
            ["No. KK", <Peek masked={maskKK(f.kk)} full={f.kk} label="Nomor KK" />],
            ["No. telepon", <Peek masked={maskPhone(a.phone)} full={phone(a.phone)} label="Nomor telepon" />],
            ["Alamat KTP", a.address],
          ]}
        />
        <Fields
          title="Hubungan perbankan"
          rows={[
            ["Private Banker", a.pb],
            ["Cabang", a.branch],
            ["Posisi data CPS", <span className="num">{date(a.cpsAsOf)}</span>],
            ["Data keluarga", <span className="num">Diperbarui {date(f.link.refreshedAt)}</span>],
            ["Persetujuan", <Chip tone={consent[1]}>{consent[0]}</Chip>],
          ]}
        />
      </div>
    </div>
  )
}

/** For a searched person in the family. A person whose link is not verified yet gets the reason. */
function Notice({ dari, f }: { dari?: string; f: Family }) {
  const shown = f.members.some((m) => m.customer.cif === dari && m.relation !== "Anchor")
  const searched = dari && dari !== f.anchor.cif && f.link.members.some((m) => m.cif === dari) ? findCustomer(dari) : undefined
  if (!searched) return null
  return (
    <p className="flex items-center gap-2 rounded-md bg-accent-soft px-4 py-3 text-sm text-text">
      <Info className="size-4 shrink-0 text-accent" aria-hidden />
      <span>
        Anda mencari <b>{searched.name}</b>. Keluarga ditampilkan dari UBO: <b>{f.anchor.name}</b>.
        {!shown &&
          (f.state === "no-consent"
            ? " Data keluarga belum dapat ditampilkan karena persetujuan nasabah belum tersedia."
            : " Hubungan keluarga nasabah tersebut belum terverifikasi sehingga belum ditampilkan.")}
      </span>
    </p>
  )
}

/** Display wording for the consent states. The data keeps the short codes. */
const CONSENT: Record<Consent, [string, "ok" | "warn" | "danger"]> = {
  Ada: ["Disetujui", "ok"],
  "Belum ada": ["Menunggu persetujuan", "warn"],
  Ditarik: ["Dicabut", "danger"],
}

function FamilyBody({ f, dari, open }: { f: Family; dari?: string; open: (i: number) => void }) {
  if (f.state !== "ok") return <EmptyFamily state={f.state} />
  return (
    <div className="flex flex-col gap-8">
      <SummaryStrip family={f} />
      <FamilyTree family={f} highlight={dari} onOpen={open} />
      <MemberTable family={f} highlight={dari} onOpen={open} />
      <ReportButton />
    </div>
  )
}

/** FR-57: only with ?dev=1. Never visible in presentation mode. */
function DevRefresh() {
  const navigate = useNavigate()
  const on = isSimulated()
  const toggle = () => {
    setSimulated(!on)
    // Reopen from Budi, so the lookup rules pick the anchor again.
    navigate("/family-customer-view/0023456701?tab=family&dev=1")
  }
  return (
    <div className="no-print flex items-center gap-3 rounded-md border border-dashed border-field px-4 py-3 text-sm">
      <span className="flex-1 text-quiet">Mode pengembang: {on ? "simulasi pembaruan Family Link aktif, Wati menjadi UBO" : "data awal"}</span>
      <Button size="sm" onClick={toggle}>{on ? "Kembalikan data awal" : "Simulasikan pembaruan Family Link"}</Button>
    </div>
  )
}

export function Result() {
  const { cif = "" } = useParams()
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState<number | null>(null)
  const { customers, links } = currentData()
  // Same rules as the search: unknown or bad data shows the reason, a non-anchor opens the anchor family.
  const c = findCustomer(cif, customers)
  const r = c?.kk ? lookup(c.kk, cif, customers) : ({ ok: false, error: c ? "kk-check" : "not-found" } as const)
  if (!r.ok) return <NotFound message={LOOKUP_MESSAGES[r.error]} />
  if (r.anchorCif !== cif) {
    const next = new URLSearchParams(params)
    next.set("dari", cif)
    return <Navigate to={`/family-customer-view/${r.anchorCif}?${next}`} replace />
  }

  const f = buildFamily(cif, customers, links)
  const tab = (TABS.includes(params.get("tab") as Tab) ? params.get("tab") : "cps") as Tab
  const dari = params.get("dari") ?? undefined
  const setTab = (t: Tab) =>
    setParams((p) => {
      p.set("tab", t)
      return p
    })

  return (
    <>
      <Page className="flex flex-col gap-6">
        {params.get("dev") === "1" && <DevRefresh />}
        <Identity f={f} />
        <Notice dari={dari} f={f} />
        <Tabs tab={tab} setTab={setTab} count={f.state === "ok" ? f.members.length - 1 : 0} />
        <div role="tabpanel" id="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "cps" && <CpsView customer={f.anchor} compact />}
          {tab === "family" && <FamilyBody f={f} dari={dari} open={setDrawer} />}
          {tab === "portfolio" && (f.state === "ok" ? <FamilyPortfolio family={f} /> : <EmptyFamily state={f.state} />)}
        </div>
      </Page>
      <MemberDrawer family={f} index={drawer} onChange={setDrawer} />
    </>
  )
}

/** A deep link that the search would refuse says why, instead of jumping back silently. */
function NotFound({ message }: { message: string }) {
  return (
    <Page className="flex flex-col items-start gap-4">
      <h2 className="heading-3">Data keluarga tidak dapat ditampilkan</h2>
      <p className="max-w-prose text-quiet">{message}</p>
      <Link to="/family-customer-view" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> Kembali ke pencarian
      </Link>
    </Page>
  )
}
