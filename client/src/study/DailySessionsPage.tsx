import { useState } from "react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import { pageTitle } from "@/lib/title"
import { useDiscardSessions } from "./api"

/** The settings page that discards the study sessions of every source. */
export function DailySessionsPage() {
  const [confirming, setConfirming] = useState(false)
  // Held here, not in the dialog, which closes before its request finishes.
  const discardSessions = useDiscardSessions()

  return (
    <section className="flex min-w-0 flex-col items-start gap-6">
      <title>{pageTitle("Daily Sessions")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Daily Sessions
        </h1>
        <p className="text-muted-foreground">
          Remove every stored daily study session. Useful when you want to start
          the day over from scratch.
        </p>
      </header>
      <Button
        variant="destructive"
        disabled={discardSessions.isPending}
        onClick={() => setConfirming(true)}
      >
        Cleanup daily sessions
      </Button>
      <ConfirmationDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => discardSessions.mutate()}
      >
        Delete all daily study sessions? This cannot be undone.
      </ConfirmationDialog>
    </section>
  )
}
