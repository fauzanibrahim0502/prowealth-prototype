import { useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { pct, rp, rpFull } from "@/lib/format"
import { cn } from "@/lib/cn"
import { Money } from "./ui"

// Categorical slots in fixed order, darkened to sit with the UI tones (BRI blue L 0.52, navy L 0.33).
// Validated with the dataviz palette checker: adjacent CVD ΔE 9.8, normal-vision ΔE 19.3, all 8 at 3:1 or more
// on the card. Charts still print name, value and share beside each swatch. Never more than 8: the rest folds into "Lainnya".
export const CATEGORICAL = [
  "oklch(0.5 0.14 252)",
  "oklch(0.58 0.15 45)",
  "oklch(0.55 0.11 170)",
  "oklch(0.66 0.13 80)",
  "oklch(0.58 0.13 355)",
  "oklch(0.48 0.13 140)",
  "oklch(0.44 0.13 282)",
  "oklch(0.52 0.17 25)",
]
const OTHER = "oklch(0.62 0.015 262)"

export type Slice = { key: string; label: string; v: number; color: string }

/** One thin single-hue bar per row. The table carries the numbers, so the bar only shows share. */
export function Bar({ share }: { share: number }) {
  return (
    <span className="block h-2 w-full rounded-full bg-sunken" aria-hidden>
      <span className="block h-2 rounded-full bg-navy" style={{ width: `${Math.max(share * 100, share > 0 ? 1 : 0)}%` }} />
    </span>
  )
}

/** One segmented control for every switch: a view mode, a time period. */
export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: [T, string][]; label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md bg-sunken p-1 text-sm">
      {options.map(([v, text]) => (
        <button
          key={v}
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "rounded-sm px-3 py-1 font-semibold whitespace-nowrap transition-colors duration-150",
            value === v ? "bg-card text-text shadow-card" : "text-quiet hover:text-text",
          )}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function ModeSwitch({ mode, setMode, label }: { mode: "bar" | "pie"; setMode: (m: "bar" | "pie") => void; label: string }) {
  return <Segmented value={mode} onChange={setMode} options={[["bar", "Tabel"], ["pie", "Diagram"]]} label={label} />
}

/**
 * Donut with a 2px gap between slices. Hovering a slice, or its legend row,
 * shows the label and share in the hole with the amount below, and dims the other slices.
 */
export function Donut({ rows, total, active, setActive, onPick, small }: {
  rows: Slice[]; total: number; active: string | null; setActive: (k: string | null) => void; onPick?: (k: string) => void; small?: boolean
}) {
  const R = 76 // leaves room for the 42px hovered stroke inside the 200 viewBox
  const C = 2 * Math.PI * R
  const hit = rows.find((r) => r.key === active)
  let offset = 0
  return (
    <div className={cn("relative shrink-0", small ? "size-44" : "size-56")}>
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden onMouseLeave={() => setActive(null)}>
        {rows.map((s) => {
          const len = total ? (s.v / total) * C : 0
          const seg = (
            <circle
              key={s.key}
              r={R}
              cx={100}
              cy={100}
              fill="none"
              stroke={s.color}
              strokeWidth={active === s.key ? 42 : 36}
              strokeDasharray={`${Math.max(len - 2, 0.5)} ${C}`}
              strokeDashoffset={-offset}
              opacity={active && active !== s.key ? 0.3 : 1}
              className={cn("transition-opacity duration-150", onPick && "cursor-pointer")}
              onMouseEnter={() => setActive(s.key)}
              onClick={() => onPick?.(s.key)}
            />
          )
          offset += len
          return seg
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center" aria-live="polite">
        <div className="flex max-w-28 flex-col items-center gap-0.5">
          <span className="text-xs leading-tight text-quiet">{hit ? hit.label : "Total"}</span>
          {hit && <span className="num text-lg font-semibold">{pct(hit.v / total)}</span>}
          <span className={cn("num font-semibold", hit ? "text-xs text-quiet" : "text-lg")}>{rp(hit ? hit.v : total)}</span>
        </div>
      </div>
    </div>
  )
}

export function Legend({ rows, total, active, setActive, onPick, canOpen, open }: {
  rows: Slice[]; total: number; active: string | null; setActive: (k: string | null) => void
  onPick?: (k: string) => void; canOpen?: (k: string) => boolean; open?: string | null
}) {
  return (
    <ul className="flex w-full min-w-0 flex-1 flex-col text-sm" onMouseLeave={() => setActive(null)}>
      {rows.map((s) => {
        const opens = canOpen?.(s.key) ?? false
        return (
          <li
            key={s.key}
            onMouseEnter={() => setActive(s.key)}
            onClick={() => onPick?.(s.key)}
            aria-expanded={opens ? open === s.key : undefined}
            className={cn(
              "flex items-center gap-3 border-b border-line py-3 transition-opacity duration-150 last:border-0",
              active && active !== s.key && "opacity-40",
              opens && "cursor-pointer",
            )}
          >
            <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className={cn("flex flex-1 items-center gap-1", opens && "font-semibold text-accent")}>
              {s.label}
              {opens && <ChevronDown className={cn("size-4 transition-transform duration-150", open === s.key && "rotate-180")} aria-hidden />}
            </span>
            <span className="font-semibold whitespace-nowrap"><Money value={rp(s.v)} full={rpFull(s.v)} /></span>
            <span className="num w-14 text-right text-quiet">{pct(total ? s.v / total : 0)}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Colors follow the row order. Past 8 rows, the smallest fold into one gray "Lainnya" slice. */
export function toSlices(rows: { key: string; label: string; v: number }[]): Slice[] {
  if (rows.length <= CATEGORICAL.length) return rows.map((r, i) => ({ ...r, color: CATEGORICAL[i] }))
  const keep = [...rows].sort((a, b) => b.v - a.v).slice(0, CATEGORICAL.length - 1)
  const kept = rows.filter((r) => keep.includes(r))
  const rest = rows.filter((r) => !keep.includes(r))
  return [
    ...kept.map((r, i) => ({ ...r, color: CATEGORICAL[i] })),
    { key: "__other", label: `Lainnya (${rest.length})`, v: rest.reduce((s, r) => s + r.v, 0), color: OTHER },
  ]
}

/** Share breakdown with a Tabel / Diagram switch. The table always lists every row. */
export function ShareChart({ title, rows, total }: { title: ReactNode; rows: { key: string; label: string; v: number }[]; total: number }) {
  const [mode, setMode] = useState<"bar" | "pie">("bar")
  const [active, setActive] = useState<string | null>(null)
  const slices = toSlices(rows.filter((r) => r.v > 0))
  return (
    <section className="@container flex min-w-0 flex-col gap-3 self-start">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 className="heading-3 flex items-center gap-1">{title}</h3>
        <ModeSwitch mode={mode} setMode={setMode} label="Tampilan komposisi" />
      </div>
      {mode === "bar" ? (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-line last:border-0">
                <td className="py-3">{r.label}</td>
                <td className="py-3 text-right font-semibold whitespace-nowrap"><Money value={rp(r.v)} full={rpFull(r.v)} /></td>
                <td className="num w-16 py-3 text-right text-quiet">{pct(total ? r.v / total : 0)}</td>
                <td className="hidden w-2/5 py-3 @xs:table-cell"><Bar share={total ? r.v / total : 0} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex flex-col items-center gap-6 py-2 @md:flex-row">
          <Donut rows={slices} total={total} active={active} setActive={setActive} small />
          <Legend rows={slices} total={total} active={active} setActive={setActive} />
        </div>
      )}
    </section>
  )
}
