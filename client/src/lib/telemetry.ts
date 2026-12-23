import { faro, initializeFaro, LogLevel } from "@grafana/faro-web-sdk"

// Build-time configuration, as Learn Language has it: never read from the server.
const APP = { name: "learn-language-client", version: "1.0.0" }

/**
 * Sends client telemetry (errors, every console level, page hide markers) to
 * the app origin's `/_telemetry/collect`, which the gateway forwards to the
 * collector. Call it first, before anything else can log.
 */
export function initTelemetry() {
  initializeFaro({
    url: new URL("/_telemetry/collect", window.location.origin).href,
    app: APP,
    // Faro skips log, debug and trace by default; capture every level.
    consoleInstrumentation: { disabledLevels: [] },
  })

  // Faro already flushes on hide; these markers show whether the hook fired.
  const marker = (reason: "pagehide" | "visibilitychange") =>
    faro.api?.pushLog([`[faro] flush on ${reason}`], { level: LogLevel.INFO })
  window.addEventListener("pagehide", () => marker("pagehide"))
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") marker("visibilitychange")
  })
}
