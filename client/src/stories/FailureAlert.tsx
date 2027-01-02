import { Button } from "@/components/ui/button"

/** Says with `message` what failed, which the button `action` tries again. */
export function FailureAlert({
  message,
  action = "Retry",
  disabled = false,
  onRetry,
}: {
  message: string
  action?: string
  disabled?: boolean
  onRetry: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-destructive-soft px-4 py-2 text-sm text-destructive-soft-foreground">
      <p role="alert" className="min-w-0 wrap-anywhere">
        {message}
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={disabled}
        focusableWhenDisabled
        className="aria-disabled:opacity-50"
        onClick={onRetry}
      >
        {action}
      </Button>
    </div>
  )
}
