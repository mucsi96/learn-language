import { Button } from "@/components/ui/button"

/**
 * The Edit Card page's heading row: the card's kind, then "Update". Without
 * `onUpdate` the card has nothing to save, so "Update" is disabled.
 */
export function CardHeader({
  kind,
  onUpdate,
  updating = false,
}: {
  kind: string
  onUpdate?: () => void
  updating?: boolean
}) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto font-heading text-2xl font-semibold text-strong-foreground">
        {kind}
      </h1>
      <Button onClick={onUpdate} disabled={!onUpdate || updating}>
        Update
      </Button>
    </header>
  )
}
