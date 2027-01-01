import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"
import { refreshBillingIssues } from "@/provider-billing/api"
import { rememberOpeningPage, sourceKey } from "@/sources/api"
import {
  coverSamePart,
  isOnPage,
  type Area,
  type PagePlace,
  type PlacedArea,
} from "./areas"
import { isWord, type FoundForCard, type NewWord } from "./found-words"
import type { PageCardType } from "./page-card-types"
import { useForgetImageAreas, useForgetPdfAreas } from "./source-words"
import { refreshImageRoom } from "./useImageRoom"

/** A piece of text on one line. Lengths are in points, from the page's top left corner. */
export type Piece = {
  text: string
  /** The start of its baseline. */
  x: number
  y: number
  /** How long it is when printed. */
  width: number
  /** The font size. */
  size: number
  /** The direction of its baseline in degrees, clockwise; 0 is to the right. */
  angle: number
}

/** A page of one of a source's PDFs with its printed size in points. */
export type PdfPage = {
  sourceType: "PDF"
  /** The PDF it belongs to. */
  fileName: string
  /** The number of the page shown, from 1 to `pageCount`. */
  page: number
  pageCount: number
  width: number
  height: number
  /** From top to bottom. */
  pieces: Piece[]
  /** The areas of it that cards were created from, whenever that was. */
  rememberedAreas: Area[]
}

/** The picture a page of an image collection is made of. */
export type PageImageFile = { id: number; fileName: string }

/** A page of an image collection, which has every page from 1 on. */
export type ImagePage = {
  sourceType: "IMAGES"
  page: number
  /** `null` for an empty page. */
  image: PageImageFile | null
  /** The areas of its image that cards were created from, whenever that was. */
  rememberedAreas: Area[]
}

/** A page of a source, by the type the source has when it is read. */
export type SourcePage = PdfPage | ImagePage

/** Where areas on the page are, or `null` for an empty page, which has none. */
function placeOf(page: SourcePage): PagePlace | null {
  if (page.sourceType === "PDF")
    return { page: page.page, fileName: page.fileName }
  return page.image && { page: page.page, imageId: page.image.id }
}

/** The key of all pages of the source. */
const sourcePagesKey = (sourceId: string) => ["source-page", sourceId]

const sourcePageKey = (
  sourceId: string,
  page: number,
  fileName: string | null
) => [...sourcePagesKey(sourceId), page, fileName]

/**
 * The page `page` of an image collection or of the source's PDF `fileName`, or of
 * the PDF shown last when that is `null`; its first or last page when the number
 * is outside the PDF. While it loads, the page before it stands in.
 *
 * Reading a page makes it the last visited one, hence the POST. So each visit
 * asks the server once: a page is neither kept after it is left, nor read again
 * while it is open, which could override a page opened on another device.
 */
export function useSourcePage(
  sourceId: string,
  page: number,
  fileName: string | null
) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: sourcePageKey(sourceId, page, fileName),
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({ id: sourceId, page: String(page) })
      if (fileName !== null) query.set("fileName", fileName)
      const sourcePage = await fetchApi<SourcePage>(
        `/api/source-page?${query}`,
        { method: "POST", signal }
      )
      await rememberOpeningPage(queryClient, sourceId, sourcePage.page)
      return sourcePage
    },
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 0,
  })
}

/** A word that AI found on a page. */
export type FoundWord = {
  type: "VOCABULARY"
  /** In its dictionary form; a noun has its article. */
  word: string
  forms: string[]
  examples: string[]
  /** The name of the model that found it. */
  extractionModel: string
  /** In Hungarian; `null` when the word could not be translated. */
  translation: {
    /** The identifier the word's card has, if there is one. */
    cardId: string
    /** What the identifiers of cards that may be duplicates of the word's begin with. */
    cardIdPrefix: string
    word: string
    /** One for each of the word's examples, in their order. */
    examples: string[]
    /** The name of the model that gave these. */
    model: string
  } | null
}

/**
 * A sentence that AI found on a page or wrote from a photo of a grammar lesson. It is
 * not translated before it gets a card.
 */
export type FoundSentence = {
  type: "SPEECH" | "GRAMMAR"
  /**
   * As it is printed, or written anew from a photo. For a grammar card its blanks are
   * filled in, each between square brackets.
   */
  sentence: string
  /** In German; only for one written from a photo whose gaps are ambiguous. */
  hint?: string
  /** The identifier the sentence's card has, if there is one. */
  cardId: string
  /** The name of the model that found or wrote it. */
  extractionModel: string
}

/** What AI found on a page to make a card of. Its type is that of the card. */
export type Found = FoundWord | FoundSentence

/** A card that a word or sentence found on a page can have. */
export type SourceCard = {
  id: string
  /** The source it belongs to. */
  sourceId: string
}

const sourceCardsKey = (sourceId: string) => ["source-page-cards", sourceId]

/**
 * The cards that count for the words found on the source's pages, by their
 * identifier. They are read while `enabled`, and forgotten when the page viewer
 * is left, so coming back never shows a card that is gone meanwhile.
 */
export function useSourceCards(sourceId: string, enabled: boolean) {
  return useQuery({
    queryKey: sourceCardsKey(sourceId),
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({ sourceId })
      const cards = await fetchApi<SourceCard[]>(
        `/api/source-page/cards?${query}`,
        { signal }
      )
      return new Map(cards.map((card) => [card.id, card]))
    },
    enabled,
    gcTime: 0,
  })
}

/** Has the cards of `useSourceCards` read again. Resolves once they are, also when that failed. */
export const refreshSourceCards = (
  queryClient: QueryClient,
  sourceId: string
): Promise<void> =>
  queryClient.invalidateQueries({ queryKey: sourceCardsKey(sourceId) })

/** A request about areas of the source's pages. */
const areasRequest = (sourceId: string, areas: PlacedArea[]) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    sourceId,
    // Of the file name and the image's identifier, JSON leaves out the one it lacks.
    areas: areas.map(({ fileName, imageId, page, edges }) => ({
      fileName,
      imageId,
      page,
      edges,
    })),
  }),
})

async function findWords(request: RequestInit): Promise<Found[]> {
  const { words } = await fetchApi<{ words: Omit<FoundWord, "type">[] }>(
    "/api/source-page/words",
    request
  )
  return words.map((word) => ({ type: "VOCABULARY", ...word }))
}

async function findSentences(
  type: FoundSentence["type"],
  path: string,
  request: RequestInit
): Promise<Found[]> {
  const { sentences } = await fetchApi<{
    sentences: Omit<FoundSentence, "type">[]
  }>(path, request)
  return sentences.map((sentence) => ({ type, ...sentence }))
}

/** How AI is asked for what cards of each type can be made of. */
const finders: Record<
  PageCardType,
  (request: RequestInit) => Promise<Found[]>
> = {
  VOCABULARY: findWords,
  SPEECH: (request) =>
    findSentences("SPEECH", "/api/source-page/sentences", request),
  GRAMMAR: (request) =>
    findSentences("GRAMMAR", "/api/source-page/grammar-sentences", request),
}

/**
 * Has AI find what cards of the `cardType` can be made of, words or sentences, in
 * areas of the source's pages, all of them together. It has succeeded once the
 * source's cards are read and the room for pictures is checked again, so what
 * changed meanwhile counts for what was found.
 */
export function useFindWords(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      cardType,
      areas,
    }: {
      cardType: PageCardType
      areas: PlacedArea[]
    }) => finders[cardType](areasRequest(sourceId, areas)),
    onSuccess: async () => {
      // Words are also found when a provider refused to translate them or another model took over.
      void refreshBillingIssues(queryClient)
      await Promise.all([
        refreshSourceCards(queryClient, sourceId),
        refreshImageRoom(queryClient),
      ])
    },
  })
}

/**
 * Has areas of the source's pages remembered, also those that are already. An
 * open page then has them among its `rememberedAreas` without being read again;
 * any other page is read when it is opened.
 */
export function useRememberAreas(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (areas: PlacedArea[]) =>
      fetchApi<void>("/api/source-page/areas", areasRequest(sourceId, areas)),
    onSuccess: (_, areas) => {
      queryClient.setQueriesData<SourcePage>(
        { queryKey: sourcePagesKey(sourceId) },
        (page) => page && withRemembered(page, areas)
      )
    },
  })
}

/** The page with those of `areas` that are on it among its remembered ones, each once. */
function withRemembered(page: SourcePage, areas: PlacedArea[]): SourcePage {
  const place = placeOf(page)
  if (!place) return page
  return {
    ...page,
    rememberedAreas: areas
      .filter((area) => isOnPage(area, place))
      .reduce(
        (remembered, { edges }) =>
          remembered.some((other) => coverSamePart(edges, other))
            ? remembered
            : [...remembered, edges],
        page.rememberedAreas
      ),
  }
}

/** A new word that may be a duplicate, by the identifier its card would get. */
export type Duplicate = {
  cardId: string
  /** The cards it may be a duplicate of, at least one. */
  matches: {
    cardId: string
    /** Why, in English; empty when the model told none. */
    reason: string
  }[]
}

/**
 * Has AI look for cards that the words may be duplicates of. Only the words with
 * such a card are answered. A failure is not reported, as the cards of the words
 * can be created all the same.
 */
export function useFindDuplicates(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (words: NewWord[]) => {
      const { duplicates } = await fetchApi<{ duplicates: Duplicate[] }>(
        "/api/source-page/duplicates",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceId,
            // The server works out the identifiers itself.
            words: words.map(({ word, translation }) => ({
              word,
              translation: translation.word,
            })),
          }),
        }
      )
      return duplicates
    },
    meta: { silent: true },
    onSuccess: () => {
      // Another model may have taken over from one that was refused.
      void refreshBillingIssues(queryClient)
    },
  })
}

/**
 * Adds a draft to the source for each of the new words and sentences, and asks no
 * AI model. With a `grammarTopic`, the sentences get grammar cards with that topic,
 * otherwise sentence cards. Resolves to the cards that were there already, which
 * stay as they are.
 */
export function useAddCards(sourceId: string) {
  return useMutation({
    mutationFn: async ({
      found,
      grammarTopic,
    }: {
      found: FoundForCard[]
      grammarTopic: string | null
    }) => {
      const words = found.filter(isWord)
      const sentences = found.filter((item) => !isWord(item))
      const existing = await Promise.all([
        words.length > 0 ? addWordCards(sourceId, words) : [],
        sentences.length > 0
          ? addSentenceCards(sourceId, sentences, grammarTopic)
          : [],
      ])
      return existing.flat()
    },
  })
}

// The server works out the identifiers of the cards itself.

const addWordCards = (sourceId: string, words: NewWord[]) =>
  fetchApi<SourceCard[]>("/api/source-page/word-cards", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sourceId,
      words: words.map(
        ({ page, word, forms, examples, extractionModel, translation }) => ({
          page,
          word,
          forms,
          examples,
          extractionModel,
          translation: {
            word: translation.word,
            examples: translation.examples,
            model: translation.model,
          },
        })
      ),
    }),
  })

function addSentenceCards(
  sourceId: string,
  found: (FoundSentence & { page: number })[],
  grammarTopic: string | null
) {
  const sentences = found.map(({ page, sentence, hint, extractionModel }) => ({
    page,
    sentence,
    hint,
    extractionModel,
  }))
  const [path, body] =
    grammarTopic === null
      ? ["/api/source-page/sentence-cards", { sourceId, sentences }]
      : [
          "/api/source-page/grammar-cards",
          { sourceId, grammarTopic, sentences },
        ]
  return fetchApi<SourceCard[]>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

/**
 * Adds a PDF to the source after those it has, or in place of the one with the
 * same name, whose areas are then forgotten. It has succeeded once the source
 * lists it.
 */
export function useAddPdf(sourceId: string) {
  const queryClient = useQueryClient()
  const forgetPdfAreas = useForgetPdfAreas()
  return useMutation({
    mutationFn: (pdf: File) => {
      const query = new URLSearchParams({ id: sourceId, fileName: pdf.name })
      return fetchApi<void>(`/api/source-document?${query}`, {
        method: "PUT",
        body: pdf,
      })
    },
    onSuccess: async (_, pdf) => {
      await queryClient.invalidateQueries({ queryKey: sourceKey(sourceId) })
      // Not before, as the replaced page could be selected on until now.
      forgetPdfAreas(pdf.name)
      // When page 1 of the replaced PDF is open, opening it again would not
      // read it anew. Not awaited, as reading it is no part of adding the PDF.
      void queryClient.resetQueries({
        queryKey: sourcePageKey(sourceId, 1, pdf.name),
      })
    },
  })
}

/** An image that has been added, with the page it became. */
type AddedPageImage = { page: number; image: PageImageFile }

/**
 * Adds an image to the image collection as the page after its last one, which the
 * answer names. When that page is open, it shows the image without being read again.
 */
export function useAddPageImage(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const query = new URLSearchParams({ id: sourceId, fileName: file.name })
      return fetchApi<AddedPageImage>(`/api/source-image?${query}`, {
        method: "POST",
        body: file,
      })
    },
    onSuccess: ({ page, image }) =>
      showImage(queryClient, sourceId, page, image),
  })
}

/**
 * Deletes the image of a page of the image collection for good, and with it the
 * areas on it. When that page is open, it is empty then without being read again.
 */
export function useDeletePageImage(sourceId: string) {
  const queryClient = useQueryClient()
  const forgetImageAreas = useForgetImageAreas()
  return useMutation({
    mutationFn: ({ page }: { page: number; image: PageImageFile }) => {
      const query = new URLSearchParams({ id: sourceId, page: String(page) })
      return fetchApi<void>(`/api/source-image?${query}`, { method: "DELETE" })
    },
    onSuccess: (_, { page, image }) => {
      showImage(queryClient, sourceId, page, null)
      forgetImageAreas(image.id)
    },
  })
}

/**
 * Has the page `page` of the image collection show the image, or none, if it is open.
 * Areas remembered on the image before are not on this one.
 */
function showImage(
  queryClient: QueryClient,
  sourceId: string,
  page: number,
  image: PageImageFile | null
) {
  queryClient.setQueriesData<SourcePage>(
    { queryKey: sourcePagesKey(sourceId) },
    (open) =>
      open?.sourceType === "IMAGES" && open.page === page
        ? { ...open, image, rememberedAreas: [] }
        : open
  )
}

/**
 * The address of a page of the source's PDF `fileName`, or of whichever PDF is
 * shown last when it is opened if that is `null`, as for an image collection.
 */
export function sourcePagePath(
  sourceId: string,
  page: number,
  fileName: string | null = null
): string {
  const path = `/sources/${encodeURIComponent(sourceId)}/pages/${page}`
  return fileName === null
    ? path
    : `${path}?${new URLSearchParams({ pdf: fileName })}`
}
