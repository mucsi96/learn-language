import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { CardType } from "@/cards/card-import"
import { fetchApi, fetchFound } from "@/lib/api"
import type { SourceGroup } from "@/source-groups/api"
import { useForgetPdfAreas } from "@/source-pages/source-words"
import type { StateCounts } from "@/study/api"

/** How many cards have each readiness, apart from the drafts. */
export type ReadinessCounts = {
  ready: number
  known: number
  inReview: number
  reviewed: number
}

/** How many cards a source holds. */
export type CardCounts = {
  /** Every card but the drafts. */
  total: number
  drafts: number
  /** The cards marked for a closer look, drafts included. */
  flagged: number
  /** The cards the learner seems to know by heart. */
  suggestedKnown: number
  /** The ready, reviewed or known cards that miss information their type needs. */
  unhealthy: number
  readiness: ReadinessCounts
  /** The ready cards only, whenever they are due. */
  states: StateCounts
}

/**
 * Where a source's cards come from: imported as JSON, looked up in a book on an
 * e-reader, the pages of a PDF, page images, uploaded lists of words, or a
 * folder of recorded stories with their texts.
 */
export type SourceType =
  | "JSON"
  | "EBOOK_DICTIONARY"
  | "PDF"
  | "IMAGES"
  | "WORD_TRIAGE"
  | "AUDIO_COLLECTION"

/** The types of sources whose pages the page viewer shows. */
type PagedSourceType = "PDF" | "IMAGES"

/** A learning source as the Sources page lists it. */
export type Source = {
  id: string
  name: string
  languageLevel: string
  /** `null` when the source belongs to no group. */
  group: SourceGroup | null
  /** How many words wait for the learner to decide on them. */
  wordsToTriage: number
  cards: CardCounts
} & (
  | { sourceType: Exclude<SourceType, PagedSourceType>; openingPage: null }
  /** It opens at the last visited page or else at its start page. */
  | { sourceType: PagedSourceType; openingPage: number }
)

/** How the words are laid out on a source's pages. */
export type FormatType =
  | "WORD_LIST_WITH_EXAMPLES"
  | "WORD_LIST_WITH_FORMS_AND_EXAMPLES"
  | "FLOWING_TEXT"

export type LanguageLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2"

/** The language the AI talks to the learner in about a source's cards. */
export type AiLanguage = "HUNGARIAN" | "ENGLISH"

/**
 * How learners meet new cards: studied at once, or previewed in a table
 * before studying.
 */
export type NewCardIntroduction = "DIRECT" | "TABLE"

/** The settings every source has, whatever its type. */
type SourceSettings = {
  name: string
  /** In the order the card types are offered. */
  cardTypes: CardType[]
  languageLevel: LanguageLevel
  /** Most cards in a day's study session; `null` for no limit. */
  cardLimit: number | null
  /** Most new cards in a day's study session; `null` for no limit. */
  newCardLimit: number | null
  newCardIntroduction: NewCardIntroduction
  aiLanguage: AiLanguage
  typingPractice: boolean
  /** The partner the learner studies the source with; `null` for none. */
  learningPartnerId: number | null
  /** The source group it belongs to; `null` for none. */
  groupId: string | null
}

/** The settings only a source with pages has. */
type PageSettings = {
  /**
   * The page a PDF source opens at until one is visited; `null` when left empty.
   * An image collection has none to choose.
   */
  startPage?: number | null
  /** `null` when none is chosen, as only vocabulary needs one. */
  formatType: FormatType | null
}

/**
 * What the learner chooses when adding a source. `fileName` names an uploaded
 * PDF, and a start page left empty means page 1. An image collection gets its
 * images later.
 */
export type NewSource = SourceSettings &
  (
    | { sourceType: "JSON" | "WORD_TRIAGE" }
    | { sourceType: "AUDIO_COLLECTION"; collectionPath: string }
    | ({ sourceType: "PDF"; fileName: string } & Partial<PageSettings>)
    | ({ sourceType: "IMAGES" } & Partial<Pick<PageSettings, "formatType">>)
  )

const sourcesKey = ["sources"]

/**
 * Every source, in ascending order of their identifiers. Asked afresh on every
 * visit, so its card counts are never those of an earlier one.
 */
export function useSources() {
  return useQuery({
    queryKey: sourcesKey,
    queryFn: () => fetchApi<Source[]>("/api/sources"),
    gcTime: 0,
  })
}

/**
 * Has the list of the Sources page read again when it is on screen, after
 * something it counts has changed.
 */
export function refreshSources(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: sourcesKey, exact: true })
}

const switcherSourcesKey = ["source-switcher"]

/**
 * Every source, in ascending order of their identifiers, for the source
 * switcher. Kept apart from `useSources`, so that neither the Sources page first
 * shows the counts of this list, nor each change of a card reads it again.
 */
export function useSwitcherSources() {
  return useQuery({
    queryKey: switcherSourcesKey,
    queryFn: ({ signal }) => fetchApi<Source[]>("/api/sources", { signal }),
    gcTime: 0,
  })
}

/**
 * Has the source switcher lead to `page` of the source `sourceId`, which the
 * server has just made the last visited one. Once this resolves the switcher
 * does, and its list is being read again, which also brings in the pages visited
 * in other windows.
 */
export async function rememberOpeningPage(
  queryClient: QueryClient,
  sourceId: string,
  page: number
): Promise<void> {
  // A list on its way may still have the page from before.
  await queryClient.cancelQueries({ queryKey: switcherSourcesKey })
  queryClient.setQueryData<Source[]>(switcherSourcesKey, (sources) =>
    sources?.map((source) =>
      source.id === sourceId && source.openingPage !== null
        ? { ...source, openingPage: page }
        : source
    )
  )
  void queryClient.invalidateQueries({ queryKey: switcherSourcesKey })
}

/**
 * Whether an audio collection can have the folder: one or more folder names,
 * each followed by "/". A name has only lower-case letters a-z and digits, in
 * parts joined by single hyphens.
 */
export function isCollectionPath(folder: string): boolean {
  return /^([a-z0-9]+(-[a-z0-9]+)*\/)+$/.test(folder)
}

/** Whether a source can get the file: PDFs are told by the ending of their name. */
export function isPdfFile(file: File): boolean {
  return file.name.toLowerCase().endsWith(".pdf")
}

/** Whether an image collection can get the file: images are told by the ending of their name. */
export function isImageFile(file: File): boolean {
  return /\.(png|jpe?g|gif|webp)$/i.test(file.name)
}

/** What the learner is told about a file that is not an `isImageFile`. */
export const onlyImageFiles =
  "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed"

/**
 * Uploads a PDF for a source to be added with its file name. It replaces the
 * PDF uploaded before under the same name, if any, whose areas are then
 * forgotten.
 */
export function useUploadPdf() {
  const forgetPdfAreas = useForgetPdfAreas()
  return useMutation({
    mutationFn: (pdf: File) =>
      fetchApi<void>(
        `/api/documents?fileName=${encodeURIComponent(pdf.name)}`,
        { method: "PUT", body: pdf }
      ),
    onSuccess: (_, pdf) => forgetPdfAreas(pdf.name),
  })
}

/**
 * Adds a source, or replaces the one with the same identifier, and refreshes
 * the list.
 */
export function useCreateSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (source: NewSource) =>
      fetchApi<Pick<Source, "id" | "name" | "languageLevel">>("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(source),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  })
}

/**
 * The settings of a source the learner may change; its identifier and type
 * stay, and a limit or start page that is `null` keeps its stored value.
 */
export type SourceChanges = SourceSettings & Partial<PageSettings>

/** Saves a source's changed settings and refreshes the list and the source. */
export function useUpdateSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: SourceChanges }) =>
      fetchApi<void>(`/api/source?id=${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  })
}

/**
 * Deletes a source with its cards for good. The list is refreshed whether or
 * not deleting succeeds, so it shows what is stored.
 */
export function useDeleteSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>(`/api/source?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  })
}

/** A source with what its own page shows. */
export type SourceDetails = {
  id: string
  name: string
  cardTypes: string[]
  /** As stored: blank when the source has no level. */
  languageLevel: string
  sourceType: SourceType
  aiLanguage: AiLanguage
  typingPractice: boolean
  /** `null` when the source has no such limit. */
  cardLimit: number | null
  /** `null` when the source has no such limit. */
  newCardLimit: number | null
  newCardIntroduction: NewCardIntroduction
  /** Cards ready to study; drafts are not counted. */
  cardCount: number
  /** `null` when the source has no learning partner. */
  learningPartnerId: number | null
  /** `null` when the source belongs to no group. */
  groupId: string | null
  /** The folder of an audio collection, ending with "/"; `null` for other source types. */
  collectionPath: string | null
  /** The page a PDF or an image collection opens at; `null` for other source types. */
  openingPage: number | null
  /** `null` when the source has none. */
  formatType: FormatType | null
  /** The PDFs in the order they were added; empty for other source types. */
  fileNames: string[]
  /** The PDF a page belongs to when none is named; `null` without a PDF. */
  openingFileName: string | null
}

/** Where the source with the identifier `id` is cached. */
export const sourceKey = (id: string) => [...sourcesKey, id]

/**
 * The source with the identifier `id`, or `null` when there is none. The
 * identifier goes in the query, so an empty one is looked up like any other.
 */
export function useSource(id: string) {
  return useQuery({
    queryKey: sourceKey(id),
    queryFn: () =>
      fetchFound<SourceDetails>(`/api/source?id=${encodeURIComponent(id)}`),
  })
}

/** The address of a source's JSON page. */
export function jsonPagePath(id: string): string {
  return `/sources/${encodeURIComponent(id)}/json`
}

/** The address of a source's study page. */
export function studyPagePath(id: string): string {
  return `/sources/${encodeURIComponent(id)}/study`
}
