import { useCallback, useEffect, useState, type ReactNode } from "react"
import { NavLink, useLocation } from "react-router"
import { Bell, ChevronDown, ChevronRight, Circle, Menu, Settings, Sun, UserRound } from "lucide-react"
import { nav, type NavItem } from "@/data/nav"
import { cn } from "@/lib/cn"
import { useToast } from "./ui"

const itemClass = "flex min-h-11 w-full items-center lg:min-h-10 gap-3 whitespace-nowrap rounded-md px-4 text-sm transition-colors duration-150"
const idle = "hover-dim text-quiet hover:text-text"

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
          cn(itemClass, isActive ? "hover-dim bg-accent font-semibold text-on-accent" : idle)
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
        <button className={cn(itemClass, "hover-dim bg-sunken text-quiet hover:text-text")} aria-expanded={open} onClick={() => setOpen(!open)}>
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

/*
 * Sidebar   Type: transform
 * | < 1024px | off-canvas drawer, opened by the menu button, closed by the scrim, Esc or navigation |
 * | 1024px+  | sticky column on the left, menu button hidden                                         |
 * One component for both: below lg it is fixed and slides in, from lg it sits in the flow.
 */
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { pathname } = useLocation()
  useEffect(onClose, [pathname, onClose])
  // Open: focus the first menu item and mark the page, so the reset shortcut and the content behind stay out of the way.
  // Close: give focus back to the menu button.
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    root.dataset.menuOpen = ""
    document.querySelector<HTMLElement>("#main-menu a, #main-menu button")?.focus()
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    addEventListener("keydown", esc)
    return () => {
      removeEventListener("keydown", esc)
      delete root.dataset.menuOpen
      document.querySelector<HTMLElement>("[aria-controls=main-menu]")?.focus()
    }
  }, [open, onClose])
  return (
    <>
      {open && <button aria-label="Tutup menu" onClick={onClose} className="no-print fixed inset-0 z-(--z-drawer) bg-scrim lg:hidden" />}
      <aside
        id="main-menu"
        className={cn(
          "no-print fixed inset-y-0 left-0 z-(--z-drawer) flex h-dvh w-76 max-w-[85vw] shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-line bg-card transition-[translate,visibility] duration-200",
          "lg:sticky lg:top-0 lg:z-auto lg:max-w-none lg:translate-x-0 lg:visible",
          open ? "translate-x-0 shadow-drawer" : "invisible -translate-x-full",
        )}
      >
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
    </>
  )
}

/*
 * Top bar   Type: contract
 * | < 1024px | menu button left, icon pill right, both below the ribbon |
 * | 1024px+  | icon pill only, top right (today)                         |
 */
function TopBar({ onMenu, menuOpen }: { onMenu: () => void; menuOpen: boolean }) {
  const toast = useToast()
  const placeholder = () => toast("Menu ini berada di luar scope simulasi")
  const iconBtn = "hover-dim grid size-11 place-items-center rounded-full text-text lg:size-10"
  return (
    <div className="no-print absolute inset-x-4 top-8 z-(--z-topbar) flex items-center justify-between sm:inset-x-6 lg:top-4 lg:justify-end">
      <button
        className={cn(iconBtn, "bg-card/95 shadow-card lg:hidden")}
        aria-label="Buka menu"
        aria-controls="main-menu"
        aria-expanded={menuOpen}
        onClick={onMenu}
      >
        <Menu className="size-5" />
      </button>
      <div className="flex items-center gap-1.5 rounded-full bg-card/95 p-1.5 pl-2 shadow-card">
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
    </div>
  )
}

/** First letter in the script face, like "Form Add New Customer" in ProWealth. */
export function PageBanner({ title }: { title: string }) {
  // Banner   Type: contract | < 1024px: height follows the title, card starts one gutter below it (16px, 24px from 640px) | 1024px+: fixed 17rem photo band (today)
  return (
    <header className="banner relative px-4 pt-24 pb-24 sm:px-6 sm:pb-26 lg:h-68 lg:px-8 lg:pt-20 lg:pb-0">
      <h1 className="text-3xl font-normal tracking-tight text-text">
        <span className="font-script text-5xl font-normal">{title[0]}</span>
        {title.slice(1)}
      </h1>
    </header>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  return (
    <div className="flex min-h-dvh bg-page">
      <Sidebar open={menu} onClose={closeMenu} />
      <main inert={menu} className="relative flex min-h-dvh min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setMenu(true)} menuOpen={menu} />
        {children}
        <footer className="mt-auto px-4 pt-2 pb-6 text-center text-xs text-quiet sm:px-8">Prototype untuk kajian, bukan production system.</footer>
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
      <PageBanner title="Family Customer View" />
      <section className={cn("relative mx-4 -mt-20 mb-8 rounded-lg bg-card p-4 shadow-card sm:mx-6 sm:p-6 lg:mx-8 lg:p-8", className)}>{children}</section>
    </>
  )
}
