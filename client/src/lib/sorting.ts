/** Orders German texts alphabetically whatever their case, with "Ü" next to "U". */
export const germanOrder = new Intl.Collator("de")

/** The column a table is sorted by, and which way; `null` while it is not sorted. */
export type Sorting<Column extends string> = {
  column: Column
  direction: "ascending" | "descending"
} | null

/** `null` when the row has no value in the column. */
type SortValue = number | string | null

/** What each column sorts a row by. */
export type SortValues<Row, Column extends string> = Record<
  Column,
  (row: Row) => SortValue
>

/**
 * The sorting after a click on the column's header: ascending, then
 * descending, then none. Another column starts with ascending.
 */
export function nextSorting<Column extends string>(
  sorting: Sorting<Column>,
  column: Column
): Sorting<Column> {
  if (sorting?.column !== column) return { column, direction: "ascending" }
  return sorting.direction === "ascending"
    ? { column, direction: "descending" }
    : null
}

/** The rows in the order of the sorting. Rows with equal values keep their order in both directions. */
export function sortRows<Row, Column extends string>(
  rows: Row[],
  sorting: Sorting<Column>,
  sortValues: SortValues<Row, Column>
): Row[] {
  if (!sorting) return rows
  const valueOf = sortValues[sorting.column]
  const sign = sorting.direction === "ascending" ? 1 : -1
  return rows.toSorted((a, b) => sign * compare(valueOf(a), valueOf(b)))
}

/** Ascending, with a missing value after every other. */
function compare(a: SortValue, b: SortValue): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? -1 : 1
}
