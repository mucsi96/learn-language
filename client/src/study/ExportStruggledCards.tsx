import { Button } from "@/components/ui/button"
import { useExportStruggledCards, useSessionStatistics } from "./api"
import { usePersonName } from "./turn"

/**
 * Offers a PDF of the cards anyone struggled with in a session. Nothing while it
 * is not known whether there are any or what the learner is called, nor when
 * there are none.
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
  const learnerName = usePersonName({ person: "LEARNER" })
  const struggled = statistics?.some((figures) => figures.struggled > 0)
  if (!struggled || learnerName === undefined) return null
  return (
    <Button
      variant="outline"
      size="lg"
      className={className}
      aria-label="Export struggled cards as PDF"
      disabled={exportCards.isPending}
      onClick={() => exportCards.mutate(learnerName)}
    >
      Export struggled cards
    </Button>
  )
}
