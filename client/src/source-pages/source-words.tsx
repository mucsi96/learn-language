import {
  createContext,
  use,
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react"
import type { FoundWord } from "./api"
import type { PlacedArea } from "./areas"

/** Areas of a source confirmed together, and the words found in them; `null` until they are. */
export type ConfirmedRequest = {
  id: number
  areas: PlacedArea[]
  words: FoundWord[] | null
}

/** The confirmed areas by the identifier of their source. */
type State = ReadonlyMap<string, ConfirmedRequest[]>

type Action =
  | { type: "confirmed"; sourceId: string; id: number; areas: PlacedArea[] }
  | { type: "found"; sourceId: string; id: number; words: FoundWord[] }
  | { type: "failed"; sourceId: string; id: number }
  | { type: "cancelled"; sourceId: string }
  | { type: "pdfReplaced"; fileName: string }

function reduce(state: State, action: Action): State {
  if (action.type === "pdfReplaced") {
    return new Map(
      [...state].map(([sourceId, confirmed]) => [
        sourceId,
        withoutPdf(confirmed, action.fileName),
      ])
    )
  }
  const confirmed = state.get(action.sourceId) ?? []
  return new Map(state).set(action.sourceId, reduceSource(confirmed, action))
}

function reduceSource(
  confirmed: ConfirmedRequest[],
  action: Exclude<Action, { type: "pdfReplaced" }>
): ConfirmedRequest[] {
  switch (action.type) {
    case "confirmed":
      return [...confirmed, { id: action.id, areas: action.areas, words: null }]
    case "found":
      return confirmed.map((request) =>
        request.id === action.id ? { ...request, words: action.words } : request
      )
    case "failed":
      return confirmed.filter(({ id }) => id !== action.id)
    case "cancelled":
      return []
  }
}

function withoutPdf(
  confirmed: ConfirmedRequest[],
  fileName: string
): ConfirmedRequest[] {
  return confirmed
    .map((request) => ({
      ...request,
      areas: request.areas.filter((area) => area.fileName !== fileName),
    }))
    .filter(({ areas }) => areas.length > 0)
}

const SourceWordsContext = createContext<{
  state: State
  dispatch: (action: Action) => void
  /** An identifier no request had before. */
  nextId: () => number
} | null>(null)

/**
 * Keeps the areas confirmed on the pages of every source, and the words found in
 * them, for as long as it is shown. Placed around the whole app, that is until
 * the app is loaded anew.
 */
export function SourceWordsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, new Map())
  // Counted here, as a request may outlast the page viewer that made it.
  const lastId = useRef(0)
  const nextId = useCallback(() => ++lastId.current, [])
  const value = useMemo(() => ({ state, dispatch, nextId }), [state, nextId])
  return <SourceWordsContext value={value}>{children}</SourceWordsContext>
}

/** What is kept for all sources, and how it changes. For the page viewer, `useSourceWords` is the way to it. */
export function useSourceWordsStore() {
  const store = use(SourceWordsContext)
  if (store === null) throw new Error("No SourceWordsProvider")
  return store
}

/**
 * Gives the function that removes the areas on the PDF `fileName`, whose pages
 * have changed, from every source: sources with a PDF of that name share it.
 */
export function useForgetPdfAreas(): (fileName: string) => void {
  const { dispatch } = useSourceWordsStore()
  return (fileName) => dispatch({ type: "pdfReplaced", fileName })
}
