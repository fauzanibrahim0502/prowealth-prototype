import type { ComponentProps, ReactNode } from "react"
import { createContext, Fragment, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from "react"
import { Eye, EyeOff, Info } from "lucide-react"
import { cn } from "@/lib/cn"
import type { CustomerStatus, Segment } from "@/data/types"

const tones = {
  navy: "bg-navy-soft text-navy",
  outline: "bg-card text-text ring-1 ring-line ring-inset",
  gold: "chip-gold",
  blue: "bg-accent-soft text-accent",
  slate: "bg-slate-soft text-slate",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
} as const
export type Tone = keyof typeof tones

export function Chip({ tone = "slate", className, ...props }: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      data-slot="chip"
      className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}
      {...props}
    />
  )
}

const segmentTone: Record<Segment, Tone> = { Private: "gold", Prioritas: "blue", "Non LNP": "slate" }
export const SegmentChip = ({ segment }: { segment: Segment }) => <Chip tone={segmentTone[segment]}>{segment}</Chip>

const statusTone: Record<CustomerStatus, Tone> = { Aktif: "ok", Dormant: "warn", "Rekening ditutup": "slate", Meninggal: "danger" }
export const statusLabel: Record<CustomerStatus, string> = {
  Aktif: "Aktif", Dormant: "Dormant", "Rekening ditutup": "Rekening ditutup", Meninggal: "Meninggal – proses waris",
}
export const StatusChip = ({ status }: { status: CustomerStatus }) => <Chip tone={statusTone[status]}>{statusLabel[status]}</Chip>

const buttonVariants = {
  primary: "hover-dim bg-accent text-on-accent",
  secondary: "hover-dim border border-field bg-card text-text",
  ghost: "hover-dim text-accent",
  quiet: "hover-dim text-text",
  muted: "hover-dim text-quiet hover:text-text",
} as const
const buttonSizes = {
  md: "h-11 rounded-md px-4 lg:h-10",
  sm: "h-8 rounded-md px-2",
  icon: "size-11 rounded-md lg:size-10",
  peek: "size-7 rounded-full",
} as const

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof buttonVariants; size?: keyof typeof buttonSizes }) {
  return (
    <button
      data-slot="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-semibold transition-colors duration-150 disabled:opacity-50",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  )
}

/**
 * A tooltip in the browser top layer (native popover), placed against the viewport.
 * No scroll container, table or open dialog can clip it, and it is kept 8px inside the screen.
 * It flips to the other side of the anchor when there is no room, and closes on scroll.
 */
function Floating({
  anchor, open, onClose, id, prefer = "below", className, children,
}: {
  anchor: React.RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  id: string
  prefer?: "above" | "below"
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const a = anchor.current
    if (!el || !a) return
    if (!open) {
      if (el.matches(":popover-open")) el.hidePopover()
      return
    }
    el.showPopover()
    const M = 8
    const r = a.getBoundingClientRect()
    const t = el.getBoundingClientRect()
    const below = r.bottom + M
    const above = r.top - t.height - M
    const fitsBelow = below + t.height <= innerHeight - M
    const fitsAbove = above >= M
    const top = prefer === "above" ? (fitsAbove || !fitsBelow ? above : below) : fitsBelow || !fitsAbove ? below : above
    const left = Math.min(Math.max(r.left + r.width / 2 - t.width / 2, M), innerWidth - t.width - M)
    el.style.top = `${Math.max(top, M)}px`
    el.style.left = `${left}px`
    addEventListener("scroll", onClose, { capture: true, once: true })
    return () => removeEventListener("scroll", onClose, { capture: true })
  }, [open, anchor, onClose, prefer])
  return (
    <span
      ref={ref}
      id={id}
      role="tooltip"
      popover="manual"
      className={cn("pointer-events-none fixed inset-auto m-0 rounded-md bg-text text-card shadow-drawer", className)}
    >
      {children}
    </span>
  )
}

function useHover() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const handlers = {
    onMouseEnter: () => setOpen(true),
    onMouseLeave: close,
    onFocus: () => setOpen(true),
    onBlur: close,
  }
  return { open, close, handlers }
}

/** Hover or focus shows the text. Focusable only when it explains something, not on every number. */
export function Tip({ tip, children, focusable }: { tip: ReactNode; children: ReactNode; focusable?: boolean }) {
  const id = useId()
  const anchor = useRef<HTMLElement>(null)
  const { open, close, handlers } = useHover()
  const Root = focusable ? "button" : "span"
  return (
    <Root
      ref={anchor as React.Ref<never>}
      type={focusable ? "button" : undefined}
      data-tip=""
      className="inline-flex rounded-full"
      aria-describedby={focusable ? id : undefined}
      {...handlers}
    >
      {children}
      <Floating anchor={anchor} open={open} onClose={close} id={id} prefer="above" className="px-2 py-1 text-xs font-normal whitespace-nowrap">
        {tip}
      </Floating>
    </Root>
  )
}

/**
 * Short value with the full rupiah in a tooltip. Screen readers get the full value.
 * With `parts`, the tooltip lists what the value is made of, one label and value per line.
 */
export function Money({ value, full, parts, className }: { value: string; full: string; parts?: [string, string][]; className?: string }) {
  const tip = parts ? (
    <span className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 py-0.5 text-left">
      {parts.map(([label, v]) => (
        <Fragment key={label}>
          <span>{label}:</span>
          <span className="num text-right">{v}</span>
        </Fragment>
      ))}
    </span>
  ) : full
  return (
    <span className={cn("num", className)}>
      <Tip tip={tip}>
        <span aria-hidden>{value}</span>
        <span className="sr-only">{parts ? parts.map(([l, v]) => `${l}: ${v}`).join(", ") : full}</span>
      </Tip>
    </span>
  )
}

/** One row of headline figures, all at the same size. */
/**
 * KPI row   Type: reflow
 * | narrow | 2 columns, no dividers                      |
 * | wide   | one row, hairline dividers ("divider" class) |
 * The caller passes the grid columns and the divider class for the same breakpoint.
 */
export function Kpis({ items, className, divider }: { items: { label: string; value: string; full: string }[]; className?: string; divider?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-8", className)}>
      {items.map((k, i) => (
        <div key={k.label} className={cn("flex min-w-0 flex-col", i > 0 && divider)}>
          <dt className="flex-1 text-sm text-quiet">{k.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight">
            <Money value={k.value} full={k.full} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

const ToastCtx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState("")
  const timer = useRef(0)
  const show = useCallback((m: string) => {
    window.clearTimeout(timer.current)
    setMsg(m)
    timer.current = window.setTimeout(() => setMsg(""), 2500)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-(--z-toast) flex justify-center">
        {msg && <p className="rounded-md bg-text px-4 py-2 text-sm text-card shadow-drawer">{msg}</p>}
      </div>
    </ToastCtx.Provider>
  )
}

/**
 * Masked identifier with a reveal toggle. Both versions sit in one grid cell and the hidden one keeps
 * its width, so the column and the eye button never move when the user toggles.
 * Every value starts masked again on the next screen.
 */
export function Peek({ masked, full, label }: { masked: string; full: string; label: string }) {
  const [shown, setShown] = useState(false)
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span className="num grid">
        <span className={cn("col-start-1 row-start-1", shown && "invisible")} aria-hidden={shown}>
          {/* Each dot takes one digit width (1ch), so masked and full values are equally wide. */}
          {[...masked].map((ch, i) => (ch === "•" ? <span key={i} className="inline-block text-center" style={{ width: "1ch" }}>•</span> : ch))}
        </span>
        <span className={cn("col-start-1 row-start-1", !shown && "invisible")} aria-hidden={!shown}>{full}</span>
      </span>
      <Button
        variant="muted"
        size="peek"
        aria-label={`${shown ? "Sembunyikan" : "Tampilkan"} ${label}`}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
      </Button>
    </span>
  )
}

/**
 * The one pattern for explanations: an (i) next to a heading or label. Hover or keyboard focus opens it,
 * so footnotes stay out of the layout. Data, warnings and empty states never go in here.
 */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const anchor = useRef<HTMLButtonElement>(null)
  const { open, close, handlers } = useHover()
  return (
    <span className="inline-flex align-middle">
      <button
        ref={anchor}
        type="button"
        aria-label={`Keterangan ${label}`}
        aria-describedby={id}
        className="grid size-6 place-items-center rounded-full text-quiet transition-colors duration-150 hover-dim hover:text-text"
        {...handlers}
      >
        <Info className="size-4" aria-hidden />
      </button>
      <Floating
        anchor={anchor}
        open={open}
        onClose={close}
        id={id}
        className="w-80 max-w-[calc(100vw-1rem)] flex-col gap-2 rounded-md px-4 py-3 text-left text-sm font-normal tracking-normal whitespace-normal normal-case [&:popover-open]:flex"
      >
        {children}
      </Floating>
    </span>
  )
}

/**
 * Sideways scroll box for wide tables. Focusable and named, so keyboard users can scroll it with the arrow keys.
 * Phones scroll, wide screens never do (see .table-scroll and .sticky-first in styles.css).
 */
export function ScrollBox({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className={cn("table-scroll rounded-sm", className)}>
      {children}
    </div>
  )
}
