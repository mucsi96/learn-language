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

// Legacy loads each resource once: no retry of a failed request (each failure
// shows a notification) and no refetch when the window regains focus or the
// network comes back.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>
)
