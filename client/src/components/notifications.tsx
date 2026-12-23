import { useSyncExternalStore } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

/** How long a notification stays open, as legacy's snack bar. */
const DURATION_MS = 4000

/**
 * The open notification, if any. Legacy keeps one snack bar: a new one
 * replaces the open one and starts its own timer.
 */
let current: string | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function show(message: string | null): void {
  clearTimeout(timer)
  current = message
  if (message !== null) timer = setTimeout(() => show(null), DURATION_MS)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the error notification with `message`, replacing the open one. */
export function notifyError(message: string): void {
  show(message)
}

/**
 * The legacy error snack bar: at the top end of the screen, in the error-soft
 * colors, with a "Dismiss" action. Mounted once, outside the page, so it stays
 * open while the user navigates.
 */
export function Notifications() {
  const message = useSyncExternalStore(subscribe, () => current)

  if (message === null) return null

  return (
    <Alert className="fixed end-2 top-2 z-50 flex w-auto max-w-[min(42rem,calc(100vw-1rem))] items-center gap-4 border-transparent bg-destructive-soft text-destructive-soft-foreground shadow-lg">
      <AlertDescription className="min-w-0 text-sm break-words text-destructive-soft-foreground">
        {message}
      </AlertDescription>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive-soft-foreground hover:bg-destructive-soft-foreground/10 hover:text-destructive-soft-foreground"
        onClick={() => show(null)}
      >
        Dismiss
      </Button>
    </Alert>
  )
}
