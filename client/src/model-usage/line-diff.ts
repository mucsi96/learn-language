import { diffArrays } from "diff"

/** A line of two compared texts: in both, only in the first, or only in the second. */
export type DiffLine = { text: string; change: "kept" | "removed" | "added" }

/**
 * The lines of both texts in their order, with as few differences as possible.
 * Where lines were replaced, the removed ones come first.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  // The package's own line diff would take a last line without a line break for another line.
  return diffArrays(before.split("\n"), after.split("\n")).flatMap(
    ({ value, removed, added }) =>
      value.map((text) => ({
        text,
        change: removed ? "removed" : added ? "added" : "kept",
      }))
  )
}
