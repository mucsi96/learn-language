import {
  createContext,
  use,
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react"
import type { CardType } from "@/cards/card-import"
import { overlap, type PlacedArea } from "./areas"
import type { WordOnPage } from "./found-words"

/** Areas of a source confirmed together, and the words found in them; `null` until they are. */
export type ConfirmedRequest = {
  id: number
  areas: PlacedArea[]
  words: WordOnPage[] | null
}

/** The areas on the pages of a source, the words removed from it, and the kind of cards to make. */
type SourceAreas = {
  /** Not confirmed yet, in the order they were selected. */
  selected: PlacedArea[]
  confirmed: ConfirmedRequest[]
  /** The card identifiers of the words the learner removed, in whatever areas they are found. */
  removedWords: string[]
  /** Chosen by the learner; `null` until then, and for a source that needs no choice. */
  cardType: CardType | null
}

const noAreas: SourceAreas = {
  selected: [],
  confirmed: [],
  removedWords: [],
  cardType: null,
}

/** The areas by the identifier of their source. */
type State = ReadonlyMap<string, SourceAreas>

type SourceAction =
  | { type: "selected"; area: PlacedArea }
  | { type: "removed"; area: PlacedArea }
  | { type: "confirmed"; id: number; areas: PlacedArea[] }
  | { type: "found"; id: number; words: WordOnPage[] }
  | { type: "failed"; id: number }
  | { type: "cancelled" }
  | { type: "wordsRemoved"; cardIds: string[] }
  | { type: "cardTypeChosen"; cardType: CardType }

type Action =
  | (SourceAction & { sourceId: string })
  | { type: "pdfReplaced"; fileName: string }

function reduce(state: State, action: Action): State {
  if (action.type === "pdfReplaced") {
    return new Map(
      [...state].map(([sourceId, areas]) => [
        sourceId,
        withoutPdf(areas, action.fileName),
      ])
    )
  }
  const areas = state.get(action.sourceId) ?? noAreas
  return new Map(state).set(action.sourceId, reduceSource(areas, action))
}

function reduceSource(areas: SourceAreas, action: SourceAction): SourceAreas {
  const { selected, confirmed, removedWords } = areas
  switch (action.type) {
    case "selected":
      return selected.some((other) => overlap(other, action.area))
        ? areas
        : { ...areas, selected: [...selected, action.area] }
    case "removed":
      return {
        ...areas,
        selected: selected.filter((area) => area !== action.area),
      }
    case "confirmed":
      return {
        ...areas,
        selected: [],
        confirmed: [
          ...confirmed,
          { id: action.id, areas: action.areas, words: null },
        ],
      }
    case "found":
      return {
        ...areas,
        confirmed: confirmed.map((request) =>
          request.id === action.id
            ? { ...request, words: action.words }
            : request
        ),
      }
    case "failed":
      return {
        ...areas,
        confirmed: confirmed.filter(({ id }) => id !== action.id),
      }
    case "cancelled":
      return { ...areas, selected: [], confirmed: [] }
    case "wordsRemoved":
      return { ...areas, removedWords: [...removedWords, ...action.cardIds] }
    case "cardTypeChosen":
      return { ...areas, cardType: action.cardType }
  }
}

function withoutPdf(areas: SourceAreas, fileName: string): SourceAreas {
  const isKept = (area: PlacedArea) => area.fileName !== fileName
  return {
    ...areas,
    selected: areas.selected.filter(isKept),
    confirmed: areas.confirmed
      .map((request) => ({ ...request, areas: request.areas.filter(isKept) }))
      .filter(({ areas }) => areas.length > 0),
  }
}

const SourceWordsContext = createContext<{
  state: State
  dispatch: (action: Action) => void
  /** An identifier no request had before. */
  nextId: () => number
} | null>(null)

/**
 * Keeps the areas selected and confirmed on the pages of every source, and the
 * words found in them and removed, and the card type chosen for it, for as long
 * as it is shown. Placed around the whole app, that is until the app is loaded
 * anew.
 */
export function SourceWordsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reduce, new Map())
  // Counted here, as a request may outlast the page viewer that made it.
  const lastId = useRef(0)
  const nextId = useCallback(() => ++lastId.current, [])
  const value = useMemo(() => ({ state, dispatch, nextId }), [state, nextId])
  return <SourceWordsContext value={value}>{children}</SourceWordsContext>
}

function useSourceWordsStore() {
  const store = use(SourceWordsContext)
  if (store === null) throw new Error("No SourceWordsProvider")
  return store
}

/** The areas of the source, and how they change. For the page viewer, `useSourceWords` is the way to them. */
export function useSourceAreas(sourceId: string) {
  const { state, dispatch, nextId } = useSourceWordsStore()
  return {
    areas: state.get(sourceId) ?? noAreas,
    dispatch: (action: SourceAction) => dispatch({ ...action, sourceId }),
    nextId,
  }
}

/**
 * Gives the function that removes the areas on the PDF `fileName`, whose pages
 * have changed, from every source: sources with a PDF of that name share it.
 */
export function useForgetPdfAreas(): (fileName: string) => void {
  const { dispatch } = useSourceWordsStore()
  return (fileName) => dispatch({ type: "pdfReplaced", fileName })
}
