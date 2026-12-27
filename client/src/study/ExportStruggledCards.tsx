import { Button } from "@/components/ui/button"
import { useExportStruggledCards, useSessionStatistics } from "./api"

/**
 * Offers a PDF of the cards struggled with in a session studied alone. Nothing
 * while it is not known whether there are any, nor when there are none.
 */
export function ExportStruggledCards({
  sourceId,
  sessionId,
  className,
}: {
  sourceId: string
  sessionId: string
  className?: string
}) {
  const { data: statistics } = useSessionStatistics(sourceId, sessionId)
  const exportCards = useExportStruggledCards(sessionId)
  const struggled = statistics?.some(
    (figures) => figures.who === null && figures.struggled > 0
  )
  if (!struggled) return null
  return (
    <Button
      variant="outline"
      size="lg"
      className={className}
      aria-label="Export struggled cards as PDF"
      disabled={exportCards.isPending}
      onClick={() => exportCards.mutate()}
    >
      Export struggled cards
    </Button>
  )
}
