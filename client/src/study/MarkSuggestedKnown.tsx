import { Button } from "@/components/ui/button"
import {
  countWords,
  useMarkSuggestedKnown,
  useSuggestedKnownCount,
} from "./api"

/**
 * Offers to mark every card of the source the learner seems to know by heart as
 * known. Nothing while it is not known how many there are, nor when there are
 * none.
 */
export function MarkSuggestedKnown({
  sourceId,
  className,
}: {
  sourceId: string
  className?: string
}) {
  const { data: count } = useSuggestedKnownCount(sourceId)
  const markKnown = useMarkSuggestedKnown(sourceId)
  if (!count) return null
  return (
    <Button
      variant="outline"
      size="lg"
      className={className}
      disabled={markKnown.isPending}
      onClick={() => markKnown.mutate()}
    >
      Mark {countWords(count)} as known
    </Button>
  )
}
