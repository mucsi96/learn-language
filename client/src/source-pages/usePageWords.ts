import { useReducer, useRef } from "react"
import { useFindWords, type FoundWord, type SourcePage } from "./api"
import { overlap, type Area } from "./areas"
import type { ConfirmedAreas } from "./found-words"

type State = {
  /** Not confirmed yet, in the order they were selected. */
  selected: Area[]
  confirmed: (ConfirmedAreas & { id: number })[]
}

type Action =
  | { type: "selected"; area: Area }
  | { type: "removed"; area: Area }
  | { type: "cancelled" }
  | { type: "confirmed"; id: number }
  | { type: "found"; id: number; words: FoundWord[] }
  | { type: "failed"; id: number }

const nothingSelected: State = { selected: [], confirmed: [] }

function reduce(state: State, action: Action): State {
  const { selected, confirmed } = state
  switch (action.type) {
    case "selected":
      return selected.some((area) => overlap(area, action.area))
        ? state
        : { ...state, selected: [...selected, action.area] }
    case "removed":
      return {
        ...state,
        selected: selected.filter((area) => area !== action.area),
      }
    case "cancelled":
      return nothingSelected
    case "confirmed":
      return {
        selected: [],
        confirmed: [
          ...confirmed,
          { id: action.id, areas: selected, words: null },
        ],
      }
    case "found":
      return {
        ...state,
        confirmed: confirmed.map((entry) =>
          entry.id === action.id ? { ...entry, words: action.words } : entry
        ),
      }
    case "failed":
      return {
        ...state,
        confirmed: confirmed.filter(({ id }) => id !== action.id),
      }
  }
}

/**
 * The areas selected and confirmed on a page, and the words found in them.
 * `select` adds an area unless it overlaps a selected one, and `remove` takes a
 * selected one away. `confirm` has the words in the selected areas found; when
 * that fails, these areas are gone. `cancel` clears everything, also the areas
 * whose words are still being found.
 */
export function usePageWords(sourceId: string, { fileName, page }: SourcePage) {
  const [{ selected, confirmed }, dispatch] = useReducer(
    reduce,
    nothingSelected
  )
  const { mutateAsync: findWords } = useFindWords(sourceId)
  const lastId = useRef(0)

  return {
    selected,
    confirmed,
    select: (area: Area) => dispatch({ type: "selected", area }),
    remove: (area: Area) => dispatch({ type: "removed", area }),
    cancel: () => dispatch({ type: "cancelled" }),
    confirm: () => {
      const id = ++lastId.current
      dispatch({ type: "confirmed", id })
      // The promise, as the callbacks of `mutate` only tell of the latest call.
      findWords(selected.map((edges) => ({ fileName, page, edges }))).then(
        (words) => dispatch({ type: "found", id, words }),
        () => dispatch({ type: "failed", id })
      )
    },
  }
}
