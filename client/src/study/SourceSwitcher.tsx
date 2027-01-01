import { studyPagePath } from "@/sources/api"
import { SourceMenu } from "@/sources/SourceMenu"
import { StateCountBadges } from "./StateCountBadges"
import { useDueCounts } from "./api"
import { TurnSlot } from "./turn"

/**
 * The source switcher of the study page of the source `sourceId`, which opens
 * the study page of any of the learner's sources, each listed with its due
 * counts. The turn indicator has its place before it.
 */
export function SourceSwitcher({ sourceId }: { sourceId: string }) {
  const { data: sources, isPending } = useDueCounts()
  return (
    <>
      {!isPending && <TurnSlot />}
      <SourceMenu
        sourceId={sourceId}
        sources={sources}
        isPending={isPending}
        pathOf={({ id }) => studyPagePath(id)}
        detailsOf={({ due }) => (
          <StateCountBadges counts={due} label="Due cards" />
        )}
      />
    </>
  )
}
