import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react"
import { overlap, type PlacedArea } from "./areas"
import type { FoundOnPage } from "./found-words"
import { onlyPageCardType, type PageCardType } from "./page-card-types"

/**
 * Areas of a source confirmed together to make cards of the `cardType`, and the
 * words or sentences found in them; `null` until they are. Sentences written from
 * a photo of a grammar lesson are an entry of their own, without areas.
 */
export type ConfirmedRequest = {
  id: number
  cardType: PageCardType
  fromPhoto: boolean
  areas: PlacedArea[]
  words: FoundOnPage[] | null
}

/** Having sentences written from the photo that waits at a source. */
export type PhotoWork = {
  /** How many sentences the learner wants. */
  count: number
  /**
   * The last try, and the photo it began with; `null` before the first one and after
   * a success. Without an `error` it is under way.
   */
  creation: { photoId: string; error: string | null } | null
}

/** The areas on the pages of a source, the words removed from it, and the kind of cards to make. */
type SourceAreas = {
  /** Not confirmed yet, in the order they were selected. */
  selected: PlacedArea[]
  confirmed: ConfirmedRequest[]
  /** The card identifiers of the words the learner removed, in whatever areas they are found. */
  removedWords: string[]
  /**
   * Chosen by the learner, also by having sentences written from a photo, which are
   * for grammar cards; `null` until then.
   */
  cardType: PageCardType | null
  /** The source's only card type when it was read last; `null` if it had several or none for pages. */
  onlyCardType: PageCardType | null
  /** Kept here, as it goes on when the page viewer is left. */
  photo: PhotoWork
}

const noPhotoWork: PhotoWork = { count: 10, creation: null }

const noAreas: SourceAreas = {
  selected: [],
  confirmed: [],
  removedWords: [],
  cardType: null,
  onlyCardType: null,
  photo: noPhotoWork,
}

/** The areas by the identifier of their source. */
type State = ReadonlyMap<string, SourceAreas>

type SourceAction =
  | { type: "selected"; area: PlacedArea }
  | { type: "removed"; area: PlacedArea }
  | {
      type: "confirmed"
      id: number
      cardType: PageCardType
      areas: PlacedArea[]
    }
  | { type: "found"; id: number; words: FoundOnPage[] }
  | { type: "failed"; id: number }
  | { type: "cancelled" }
  | { type: "wordsRemoved"; cardIds: string[] }
  | { type: "cardTypeChosen"; cardType: PageCardType }
  | { type: "cardTypesRead"; cardTypes: string[] }
  | { type: "photoCountChosen"; count: number }
  | { type: "sentencesRequested"; photoId: string }
  | { type: "sentencesWritten"; id: number; words: FoundOnPage[] }
  | { type: "sentencesFailed"; photoId: string; error: string }

type Action =
  | (SourceAction & { sourceId: string })
  | { type: "pdfReplaced"; fileName: string }
  | { type: "imageDeleted"; imageId: number }

function reduce(state: State, action: Action): State {
  if (action.type === "pdfReplaced")
    return keepAreas(state, ({ fileName }) => fileName !== action.fileName)
  if (action.type === "imageDeleted")
    return keepAreas(state, ({ imageId }) => imageId !== action.imageId)
  const areas = state.get(action.sourceId) ?? noAreas
  const changed = reduceSource(areas, action)
  return changed === areas
    ? state
    : new Map(state).set(action.sourceId, changed)
}

function reduceSource(areas: SourceAreas, action: SourceAction): SourceAreas {
  const { selected, confirmed, removedWords, photo } = areas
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
          {
            id: action.id,
            cardType: action.cardType,
            fromPhoto: false,
            areas: action.areas,
            words: null,
          },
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
      return {
        ...areas,
        selected: [],
        confirmed: confirmed.filter(({ fromPhoto }) => fromPhoto),
      }
    case "wordsRemoved":
      return { ...areas, removedWords: [...removedWords, ...action.cardIds] }
    case "cardTypeChosen":
      return { ...areas, cardType: action.cardType }
    case "cardTypesRead":
      return withCardTypes(areas, action.cardTypes)
    case "photoCountChosen":
      return { ...areas, photo: { ...photo, count: action.count } }
    case "sentencesRequested":
      return {
        ...areas,
        cardType: "GRAMMAR",
        photo: { ...photo, creation: { photoId: action.photoId, error: null } },
      }
    case "sentencesWritten":
      return {
        ...areas,
        // In place of the sentences of an earlier photo.
        confirmed: [
          ...confirmed.filter(({ fromPhoto }) => !fromPhoto),
          {
            id: action.id,
            cardType: "GRAMMAR",
            fromPhoto: true,
            areas: [],
            words: action.words,
          },
        ],
        photo: noPhotoWork,
      }
    case "sentencesFailed":
      return {
        ...areas,
        photo: {
          ...photo,
          creation: { photoId: action.photoId, error: action.error },
        },
      }
  }
}

/**
 * The areas once the source is known to have `cardTypes`. What was confirmed or
 * chosen for a card type it no longer has is gone. Areas from when it had a
 * single one were meant for that, so it counts as chosen when further ones join
 * it.
 */
function withCardTypes(areas: SourceAreas, cardTypes: string[]): SourceAreas {
  const confirmed = areas.confirmed.filter(({ cardType }) =>
    cardTypes.includes(cardType)
  )
  const hasAreas = areas.selected.length > 0 || confirmed.length > 0
  const meant = hasAreas && cardTypes.length > 1 ? areas.onlyCardType : null
  const cardType = areas.cardType ?? meant
  return {
    ...areas,
    confirmed,
    cardType:
      cardType !== null && cardTypes.includes(cardType) ? cardType : null,
    onlyCardType: onlyPageCardType(cardTypes),
  }
}

/**
 * Only the areas of each source that `isKept` tells, and what was found in them.
 * Areas confirmed together were read together, so what was found in them stays as
 * long as one of them does. Sentences from a photo are in no area and always stay.
 */
function keepAreas(state: State, isKept: (area: PlacedArea) => boolean): State {
  return new Map(
    [...state].map(([sourceId, areas]) => [
      sourceId,
      {
        ...areas,
        selected: areas.selected.filter(isKept),
        confirmed: areas.confirmed
          .map((request) => ({
            ...request,
            areas: request.areas.filter(isKept),
          }))
          .filter(({ fromPhoto, areas }) => fromPhoto || areas.length > 0),
      },
    ])
  )
}

const SourceWordsContext = createContext<{
  state: State
  dispatch: (action: Action) => void
  /** An identifier no request had before. */
  nextId: () => number
} | null>(null)

/**
 * Keeps the areas selected and confirmed on the pages of every source, and the
 * words found in them and removed, the card type chosen for it, and how far
 * sentences are written from its photo, for as long as it is shown. Placed around
 * the whole app, that is until the app is loaded anew.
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

/**
 * The areas of the source, and how they change. `cardTypes` are those of the
 * source, `undefined` until they are read. For the page viewer,
 * `useSourceWords` is the way to them.
 */
export function useSourceAreas(
  sourceId: string,
  cardTypes: string[] | undefined
) {
  const { state, dispatch, nextId } = useSourceWordsStore()
  // The card types may also change in another tab, so what counts is when they are read.
  useEffect(() => {
    if (cardTypes) dispatch({ type: "cardTypesRead", sourceId, cardTypes })
  }, [dispatch, sourceId, cardTypes])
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

/** Gives the function that removes the areas on the page image `imageId`, which is gone. */
export function useForgetImageAreas(): (imageId: number) => void {
  const { dispatch } = useSourceWordsStore()
  return (imageId) => dispatch({ type: "imageDeleted", imageId })
}
