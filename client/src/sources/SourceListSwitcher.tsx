import { useSwitcherSources, type Source } from "./api"
import { SourceMenu } from "./SourceMenu"

/**
 * The source switcher of a page that works on the source `sourceId`. Choosing a
 * source goes to the address `pathOf` gives for it.
 */
export function SourceListSwitcher({
  sourceId,
  pathOf,
}: {
  sourceId: string
  pathOf: (source: Source) => string
}) {
  const { data: sources, isPending } = useSwitcherSources()
  return (
    <SourceMenu
      sourceId={sourceId}
      sources={sources}
      isPending={isPending}
      pathOf={pathOf}
    />
  )
}
