import { byName, type SourceGroup } from "./api"

/** Sources shown together: those of one group, those without one, or all of them. */
export type SourceSection<T> = {
  /** The group's identifier; empty for the sources without a group. */
  id: string
  /** `null` when no source has a group: the only section, without a heading. */
  heading: string | null
  sources: T[]
}

/**
 * The sections a page shows `sources` in: one per group any of them belongs
 * to, by name, then those without a group. The sources keep their order.
 */
export function sourceSections<T extends { group: SourceGroup | null }>(
  sources: T[]
): SourceSection<T>[] {
  const groups = new Map(
    sources.flatMap(({ group }) => (group ? [[group.id, group]] : []))
  )
  const ungrouped = sources.filter(({ group }) => group === null)
  const sections = byName([...groups.values()]).map(({ id, name }) => ({
    id,
    heading: name,
    sources: sources.filter(({ group }) => group?.id === id),
  }))
  if (!ungrouped.length) {
    return sections
  }
  const heading = sections.length ? "Ungrouped" : null
  return [...sections, { id: "", heading, sources: ungrouped }]
}
