import { Button } from "@/components/ui/button"

/**
 * Says that the Pomodoro could not be loaded and offers to try again. It takes
 * its own room, so it covers none of the page's controls.
 */
export function PomodoroAlert({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-destructive-soft px-4 py-2 text-sm text-destructive-soft-foreground sm:px-6"
    >
      <p>Could not load Pomodoro.</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry Pomodoro
      </Button>
    </div>
  )
}
