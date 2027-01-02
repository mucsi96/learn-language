import { Button } from "@/components/ui/button"

/** Says with `message` that what a page shows could not be read, which "Retry" tries again. */
export function ReadingFailed({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-destructive-soft px-4 py-2 text-sm text-destructive-soft-foreground">
      <p role="alert">{message}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  )
}
