import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { Loader2, Search } from "lucide-react"
import { demoHints } from "@/data/customers"
import { findCustomer, lookup, LOOKUP_MESSAGES } from "@/lib/family"
import { currentData } from "@/lib/data"
import { Page } from "@/components/AppShell"
import { Button, InfoTip } from "@/components/ui"
import { cn } from "@/lib/cn"

const RECENT_KEY = "fcv-recent"
type Recent = { kk: string; cif: string; name: string }

function readRecent(): Recent[] {
  try {
    return JSON.parse(sessionStorage.getItem(RECENT_KEY) ?? "[]")
  } catch {
    return []
  }
}
function pushRecent(r: Recent) {
  try {
    const next = [r, ...readRecent().filter((x) => x.cif !== r.cif)].slice(0, 5)
    sessionStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {}
}

function Field(props: {
  label: string
  value: string
  onChange: (v: string) => void
  error?: string
  maxLength: number
  placeholder: string
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          maxLength={props.maxLength}
          value={props.value}
          placeholder={props.placeholder}
          onChange={(e) => props.onChange(e.target.value.replace(/\D/g, ""))}
          aria-invalid={!!props.error}
          aria-describedby={props.error ? `${id}-err` : undefined}
          className={cn(
            "num h-14 w-full rounded-sm border bg-card px-4 pt-3 text-base tracking-wide placeholder:text-quiet/60 focus:border-accent",
            props.error ? "border-danger" : "border-field",
          )}
        />
        <label htmlFor={id} className="absolute top-1.5 left-4 text-xs text-quiet">
          {props.label} <span className="text-danger">*</span>
        </label>
      </div>
      {props.error && (
        <p id={`${id}-err`} className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  )
}

export function Lookup() {
  const navigate = useNavigate()
  const [kk, setKK] = useState("")
  const [cif, setCif] = useState("")
  const [errors, setErrors] = useState<{ kk?: string; cif?: string }>({})
  const [result, setResult] = useState<string>()
  const [loading, setLoading] = useState(false)
  // The spinner waits 200ms, so a fast answer never flashes it.
  const [slow, setSlow] = useState(false)
  const recent = readRecent()
  // Reset (R or Esc) remounts this form, so pending timers must die with it.
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  const run = (k: string, c: string) => {
    const e: typeof errors = {}
    if (!k) e.kk = "Wajib diisi"
    else if (k.length !== 16) e.kk = "Nomor KK harus 16 digit"
    if (!c) e.cif = "Wajib diisi"
    else if (c.length !== 10) e.cif = "CIF tidak valid"
    setErrors(e)
    setResult(undefined)
    if (e.kk || e.cif) return
    setLoading(true)
    const t = window.setTimeout(() => setSlow(true), 200)
    timers.current.push(t)
    timers.current.push(window.setTimeout(() => {
      window.clearTimeout(t)
      setSlow(false)
      setLoading(false)
      const { customers } = currentData()
      const r = lookup(k, c, customers)
      if (!r.ok) return setResult(LOOKUP_MESSAGES[r.error])
      pushRecent({ kk: k, cif: c, name: findCustomer(c, customers)!.name })
      navigate(`/family-customer-view/${r.anchorCif}${r.searchedCif !== r.anchorCif ? `?dari=${r.searchedCif}` : ""}`)
    }, 750))
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(kk, cif)
  }
  const fill = (k: string, c: string) => {
    setKK(k)
    setCif(c)
    setErrors({})
    setResult(undefined)
  }
  const reset = () => fill("", "")

  return (
    <>
      <Page>
        <div className="flex flex-wrap gap-10">
          <form onSubmit={submit} noValidate className="flex min-w-0 flex-1 basis-xl flex-col gap-6">
            <div>
              <h2 className="flex items-center gap-1 text-lg font-semibold">
                Pencarian nasabah
                <InfoTip label="Pencarian nasabah">
                  <p>Masukkan Nomor Kartu Keluarga dan CIF nasabah untuk menampilkan profil serta data keluarganya.</p>
                </InfoTip>
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Nomor Kartu Keluarga (KK)" value={kk} onChange={setKK} error={errors.kk} maxLength={16} placeholder="16 digit" />
              <Field label="CIF Nasabah" value={cif} onChange={setCif} error={errors.cif} maxLength={10} placeholder="10 digit" />
            </div>
            {result && (
              <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
                {result}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary" className="min-w-32" disabled={loading}>
                {slow ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
                {slow ? "Mencari…" : "Cari"}
              </Button>
              <Button type="button" onClick={reset}>
                Reset
              </Button>
              <Button type="button" variant="ghost" className="ml-auto" onClick={() => fill(demoHints[0].kk, demoHints[0].cif)}>
                Isi contoh Otiv
              </Button>
            </div>
            {recent.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
                <span className="text-sm text-quiet">Pencarian terakhir</span>
                {recent.map((r) => (
                  <button
                    key={r.cif}
                    type="button"
                    onClick={() => run(r.kk, r.cif)}
                    className="rounded-full border border-line px-3 py-1 text-sm hover:border-accent hover:text-accent"
                  >
                    {r.name}
                  </button>
                ))}
              </div>
            )}
          </form>

          <aside className="w-80 shrink-0 self-start rounded-md bg-sunken p-5">
            <h2 className="flex items-center gap-1 text-sm font-semibold">
              Data simulasi
              <InfoTip label="Data simulasi">
                <p>Data fiktif untuk demonstrasi. Pilih salah satu untuk mengisi formulir.</p>
              </InfoTip>
            </h2>
            <ul className="mt-3 flex flex-col">
              {demoHints.map((h) => (
                <li key={h.cif + h.kk}>
                  <button
                    type="button"
                    onClick={() => fill(h.kk, h.cif)}
                    className="flex w-full flex-col rounded-sm px-2 py-2 text-left hover:bg-card"
                  >
                    <span className="text-sm font-semibold">{h.label}</span>
                    <span className="text-xs text-quiet">{h.note}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </Page>
    </>
  )
}
