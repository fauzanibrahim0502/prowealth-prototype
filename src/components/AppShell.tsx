import { useState, type ReactNode } from "react"
import { NavLink } from "react-router"
import { Bell, ChevronDown, ChevronRight, Circle, Settings, Sun, UserRound } from "lucide-react"
import { nav, type NavItem } from "@/data/nav"
import { cn } from "@/lib/cn"
import { useToast } from "./ui"

const itemClass = "flex min-h-10 w-full items-center gap-3 whitespace-nowrap rounded-md px-4 text-sm transition-colors duration-150"
const idle = "text-quiet hover:bg-sunken hover:text-text"

function Logo() {
  return (
    <div className="flex items-center justify-between px-5 pt-6 pb-5">
      <span className="flex items-end text-text" aria-label="prowealth">
        <span className="font-logo text-2xl leading-none">P</span>
        <span className="-ml-0.5 pb-0.5 text-sm font-extrabold tracking-tight">prowealth</span>
      </span>
      <Settings className="size-4 text-quiet" aria-hidden />
    </div>
  )
}

function Item({ item }: { item: NavItem }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const Icon = item.icon
  const placeholder = () => toast("Menu ini berada di luar scope simulasi")

  if (item.to)
    return (
      <NavLink
        to={item.to}
        className={({ isActive }) =>
          cn(itemClass, isActive ? "bg-accent font-semibold text-on-accent" : idle)
        }
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 text-left">{item.label}</span>
        {item.badge && (
          <span className="shrink-0 rounded-full bg-card px-2 py-1 text-xs leading-none font-semibold tracking-wide text-accent">
            {item.badge}
          </span>
        )}
      </NavLink>
    )

  if (item.children)
    return (
      <div>
        <button className={cn(itemClass, "bg-sunken text-quiet hover:bg-line hover:text-text")} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="flex-1 text-left">{item.label}</span>
          <ChevronDown className={cn("size-4 transition-transform duration-150", open && "rotate-180")} aria-hidden />
        </button>
        {open && (
          <ul className="mt-1 flex flex-col gap-1">
            {item.children.map((c) => (
              <li key={c}>
                <button className={cn(itemClass, idle)} onClick={placeholder}>
                  <Circle className="ml-1 size-2" aria-hidden />
                  {c}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )

  return (
    <button className={cn(itemClass, idle)} onClick={placeholder}>
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className="flex-1 text-left">{item.label}</span>
      {item.chevron && <ChevronRight className="size-4" aria-hidden />}
    </button>
  )
}

function Sidebar() {
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-76 shrink-0 flex-col overflow-y-auto border-r border-line bg-card lg:flex">
      <Logo />
      <nav aria-label="Menu utama" className="flex flex-col gap-1 px-3 pb-6">
        <Item item={nav.dashboard} />
        <p className="mt-4 mb-1 flex items-center gap-2 px-4 text-xs text-quiet">
          {nav.section}
          <span className="h-px flex-1 bg-line" />
        </p>
        {nav.items.map((i) => (
          <Item key={i.label} item={i} />
        ))}
      </nav>
    </aside>
  )
}

function TopBar() {
  const toast = useToast()
  const placeholder = () => toast("Menu ini berada di luar scope simulasi")
  const iconBtn = "grid size-10 place-items-center rounded-sm text-text hover:bg-sunken"
  return (
    <div className="no-print absolute top-4 right-6 z-(--z-topbar) flex items-center gap-1 rounded-md bg-card/95 p-1 shadow-card">
      <button className={iconBtn} onClick={placeholder} aria-label="Tema">
        <Sun className="size-5" />
      </button>
      <button className={cn(iconBtn, "relative")} aria-label="Notifikasi" onClick={placeholder}>
        <Bell className="size-5" />
        <span className="absolute top-2 right-2 size-2.5 rounded-full bg-dot ring-2 ring-card" />
      </button>
      <span className="pl-1" title="Fauzan Ibrahim, Private Banker">
        <span className="sr-only">Fauzan Ibrahim, Private Banker</span>
        <span className="relative grid size-10 place-items-center rounded-full bg-text text-card">
          <UserRound className="size-5" aria-hidden />
          <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-ok ring-2 ring-card" />
        </span>
      </span>
    </div>
  )
}

/** First letter in the script face, like "Form Add New Customer" in ProWealth. */
export function PageBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <header className="banner relative h-68 px-8 pt-20">
      <h1 className="text-2xl font-normal tracking-tight text-text">
        <span className="font-script text-4xl font-normal">{title[0]}</span>
        {title.slice(1)}
      </h1>
      <p className="mt-1 text-sm text-quiet">{subtitle}</p>
    </header>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-page">
      <Sidebar />
      <main className="relative flex min-h-dvh min-w-0 flex-1 flex-col">
        <TopBar />
        {children}
        <footer className="mt-auto px-8 pt-2 pb-6 text-center text-xs text-quiet">Prototype untuk kajian, bukan production system.</footer>
      </main>
      <SimRibbon />
    </div>
  )
}

/** Shown once, at the top of the page. */
export function SimRibbon() {
  return (
    <p className="no-print fixed top-0 left-1/2 z-(--z-ribbon) -translate-x-1/2 rounded-b-md bg-warn px-3 py-1 text-xs font-semibold text-card">
      Prototype, data fiktif
    </p>
  )
}

/** Banner plus the white card that overlaps it, like every ProWealth page. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <>
      <PageBanner title="Family Customer View" subtitle="Lihat satu keluarga nasabah Private, bukan satu nasabah saja" />
      <section className={cn("relative mx-8 -mt-20 mb-8 rounded-lg bg-card p-8 shadow-card", className)}>{children}</section>
    </>
  )
}
