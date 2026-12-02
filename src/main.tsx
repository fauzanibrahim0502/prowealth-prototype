import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"
import { App } from "./App"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Chrome shows focus rings on clicks after any key press, like the R shortcut, so keep them for Tab.
addEventListener("pointerdown", () => document.documentElement.setAttribute("data-pointer", ""), true)
addEventListener("keydown", (e) => e.key === "Tab" && document.documentElement.removeAttribute("data-pointer"), true)
