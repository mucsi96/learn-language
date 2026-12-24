import { useSyncExternalStore } from "react"
import { cn } from "cn"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

/** How long a notification stays open, as legacy's snack bar. */
const DURATION_MS = 4000

type Tone = "error" | "success"
type Notification = { message: string; tone: Tone }

/** Legacy's `bt-snackbar-error` and `bt-snackbar-success` colors. */
const toneClass: Record<
  Tone,
  { container: string; text: string; button: string }
> = {
  error: {
    container: "bg-destructive-soft text-destructive-soft-foreground",
    text: "text-destructive-soft-foreground",
    button:
      "text-destructive-soft-foreground hover:bg-destructive-soft-foreground/10 hover:text-destructive-soft-foreground",
  },
  success: {
    container: "bg-success-soft text-success-soft-foreground",
    text: "text-success-soft-foreground",
    button:
      "text-success-soft-foreground hover:bg-success-soft-foreground/10 hover:text-success-soft-foreground",
  },
}

/**
 * The open notification, if any. Legacy keeps one snack bar: a new one
 * replaces the open one and starts its own timer.
 */
let current: Notification | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function show(notification: Notification | null): void {
  clearTimeout(timer)
  current = notification
  if (notification !== null) timer = setTimeout(() => show(null), DURATION_MS)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Opens the error notification with `message`, replacing the open one. */
export function notifyError(message: string): void {
  show({ message, tone: "error" })
}

/** Opens the success notification with `message`, replacing the open one. */
export function notifySuccess(message: string): void {
  show({ message, tone: "success" })
}

/**
 * The legacy snack bar: at the top end of the screen, in the error-soft or
 * success-soft colors, with a "Dismiss" action. Mounted once, outside the
 * page, so it stays open while the user navigates. Like legacy's overlay, it
 * shows above an open dialog.
 */
export function Notifications() {
  const notification = useSyncExternalStore(subscribe, () => current)

  if (notification === null) return null
  const tone = toneClass[notification.tone]

  return (
    <Alert
      className={cn(
        "fixed end-2 top-2 z-[60] flex w-auto max-w-[min(42rem,calc(100vw-1rem))] items-center gap-4 border-transparent shadow-lg",
        tone.container
      )}
    >
      <AlertDescription
        className={cn("min-w-0 text-sm break-words", tone.text)}
      >
        {notification.message}
      </AlertDescription>
      <Button
        variant="ghost"
        size="sm"
        className={tone.button}
        onClick={() => show(null)}
      >
        Dismiss
      </Button>
    </Alert>
  )
}
