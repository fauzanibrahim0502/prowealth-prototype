import { useEffect } from "react"
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router"
import { AppShell } from "@/components/AppShell"
import { ToastProvider } from "@/components/ui"
import { Lookup } from "@/pages/Lookup"
import { Result } from "@/pages/Result"

/** PM-05: "R" or Esc anywhere outside a field restarts the demo. Esc inside the drawer only closes it. */
function ResetShortcut() {
  const navigate = useNavigate()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if ((e.key.toLowerCase() !== "r" && e.key !== "Escape") || e.defaultPrevented || e.metaKey || e.ctrlKey || t.matches("input, textarea") || document.querySelector("dialog[open]") || "menuOpen" in document.documentElement.dataset) return
      navigate("/family-customer-view")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [navigate])
  return null
}

// HashRouter so the built folder works from disk with no server in the exam room.
export function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <ResetShortcut />
        <AppShell>
          <Routes>
            <Route path="/family-customer-view" element={<FreshLookup />} />
            <Route path="/family-customer-view/:cif" element={<Result />} />
            <Route path="*" element={<Navigate to="/family-customer-view" replace />} />
          </Routes>
        </AppShell>
      </ToastProvider>
    </HashRouter>
  )
}

/** A new navigation remounts the form, so Reset demo also clears the fields. */
function FreshLookup() {
  return <Lookup key={useLocation().key} />
}
