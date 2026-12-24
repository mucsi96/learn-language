import { useEffect } from "react"
import { usePathname } from "@/lib/location"

// Fixed when the app is built: usage goes to the app's own site under this
// name, so the server never hands out telemetry settings at run time.
const telemetryUrl = "/api/telemetry"
const service = "learn-language-client"

/**
 * Reports a page view when the app starts and on every page change. Usage is
 * best effort: a failure is never shown or retried, and `keepalive` lets the
 * report finish even when the page is left.
 */
export function useUsageTelemetry(): void {
  const pathname = usePathname()

  useEffect(() => {
    fetch(telemetryUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ service, event: "pageView", path: pathname }),
      keepalive: true,
    }).catch(() => {})
  }, [pathname])
}
