import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"
import { App } from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Chrome shows focus rings on clicks after any key press (for example the R shortcut).
// Keep rings for Tab navigation only.
addEventListener("pointerdown", () => document.documentElement.setAttribute("data-pointer", ""), true)
addEventListener("keydown", (e) => e.key === "Tab" && document.documentElement.removeAttribute("data-pointer"), true)
