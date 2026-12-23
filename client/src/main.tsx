import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import { App } from "./App.tsx"
import { initTelemetry } from "./lib/telemetry.ts"

initTelemetry()

console.info(
  "[boot] Faro initialized, starting bootstrap",
  JSON.stringify({
    displayMode: window.matchMedia?.("(display-mode: standalone)").matches
      ? "standalone"
      : "browser",
    visibilityState: document.visibilityState,
  })
)

const queryClient = new QueryClient()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
)
