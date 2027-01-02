import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import { navigate } from "@/lib/location"
import { notice } from "@/lib/notice"
import type { Gender, WordType } from "@/study/api"
import type { CardEntry, CardType } from "./card-import"

/** Where a card is in its learning. */
export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING"

/**
 * Where a card is between being written and being studied: still being
 * prepared, ready to study, waiting for the learner's approval, approved but
 * not ready to study yet, or marked as known and no longer studied.
 */
export type Readiness = "DRAFT" | "READY" | "IN_REVIEW" | "REVIEWED" | "KNOWN"

/** A card as the Cards page lists it. */
export type CardSummary = {
  id: string
  readiness: Readiness
  state: CardState
  /** Memory stability in days, not rounded. */
  stability: number
  reps: number
  lapses: number
  /** The moment the card is next due (ISO 8601). */
  due: string
  /** The moment of the last grading (ISO 8601); `null` when never graded. */
  lastReview: string | null
  /** UTC calendar days since the last grading; `null` when never graded. */
  lastReviewDaysAgo: number | null
  /** How many of the latest gradings in a row were correct; `null` without a remembered grading. */
  streak: number | null
  /**
   * How well the gradings went, the latest weighing as much as all earlier
   * ones, in whole percents; `null` without a remembered grading.
   */
  score: number | null
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  /** Whether the learner seems to know it by heart, so it is suggested to be marked as known. */
  suggestedKnown: boolean
  /** Whether it is ready, reviewed or known although it misses information its type needs. */
  unhealthy: boolean
}

/**
 * What each view but the default one adds to the address of the Cards page. An
 * address that names several views shows the first of them.
 */
const viewQueries = [
  { view: "unhealthy", name: "health", value: "unhealthy" },
  { view: "draft", name: "readiness", value: "draft" },
  { view: "flagged", name: "flag", value: "flagged" },
  { view: "suggested-known", name: "suggestion", value: "known" },
] as const

/**
 * Which of a source's cards the Cards page shows. The default view, "ready",
 * starts with those past their draft but not known, and "draft" with the
 * drafts. The others only ever list the unhealthy ones, the flagged ones or
 * those suggested as known.
 */
export type CardView = "ready" | (typeof viewQueries)[number]["view"]

/**
 * Every card of the source, earliest due first. The identifier goes in the
 * query, so an empty one is looked up like any other.
 */
export function useCards(sourceId: string) {
  return useQuery({
    queryKey: ["cards", sourceId],
    queryFn: () =>
      fetchApi<CardSummary[]>(
        `/api/cards?sourceId=${encodeURIComponent(sourceId)}`
      ),
  })
}

/**
 * Has the cards of the source read again where they are shown or counted, after
 * something else added or removed some. A list on screen stays until the new one
 * is there.
 */
export async function refreshAddedCards(
  queryClient: QueryClient,
  sourceId: string
): Promise<void> {
  const cardsKey = ["cards", sourceId]
  // Forgotten, so the Cards page never shows the outdated list first.
  queryClient.removeQueries({ queryKey: cardsKey, type: "inactive" })
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: cardsKey }),
    // The Sources page and the source's own page count its cards.
    queryClient.invalidateQueries({ queryKey: ["sources"] }),
  ])
}

/** The address of a source's Cards page, showing the view. */
export function cardsPagePath(
  sourceId: string,
  view: CardView = "ready"
): string {
  const query = viewQueries.find((query) => query.view === view)
  return `/sources/${encodeURIComponent(sourceId)}/cards${query ? `?${query.name}=${query.value}` : ""}`
}

/** The view the query of a Cards page's address asks for. */
export function cardViewFrom(search: string): CardView {
  const params = new URLSearchParams(search)
  return (
    viewQueries.find(({ name, value }) => params.get(name) === value)?.view ??
    "ready"
  )
}

/** The address of a card's Edit Card page. */
export function cardPagePath(sourceId: string, cardId: string): string {
  return `/sources/${encodeURIComponent(sourceId)}/cards/${encodeURIComponent(cardId)}`
}

/**
 * The history state to open a card's Edit Card page with from a page that is
 * shown again once the card is deleted.
 */
export const returnAfterDelete = { backAfterDelete: true }

/** A German text's translations: Hungarian, English and Swiss German, each only if given. */
export type Translations = { hu?: string; en?: string; ch?: string }

/** A picture of an example. */
export type EditablePicture = {
  id: string
  /** Whether the learner marked it as a favourite, to be shown while studying. */
  isFavorite: boolean
  /** The name of the model that made it, if remembered. */
  model?: string
}

/** An example of a vocabulary card, with every picture it has. */
export type EditableExample = {
  /** The German sentence. */
  de: string
  translation: Translations
  /** Whether the card shows it while studying. */
  isSelected: boolean
  pictures: EditablePicture[]
}

/** What the Edit Card page knows of every card, whatever its type. */
export type EditableCardBase = {
  id: string
  sourceId: string
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  readiness: Readiness
}

/** A vocabulary card as the Edit Card page shows it. */
export type EditableVocabularyCard = EditableCardBase & {
  type: "VOCABULARY"
  /** The German word. */
  word: string
  wordType?: WordType
  gender?: Gender
  forms: string[]
  translation: Translations
  examples: EditableExample[]
}

/** A sentence card as the Edit Card page shows it. */
export type EditableSentenceCard = EditableCardBase & {
  type: "SPEECH"
  /** The sentence the card shows while studying, with every picture it has. */
  sentence: {
    /** The German sentence. */
    de: string
    translation: Pick<Translations, "hu" | "en">
    pictures: EditablePicture[]
  }
}

/** A grammar card as the Edit Card page shows it. */
export type EditableGrammarCard = EditableCardBase & {
  type: "GRAMMAR"
  /** The sentence the card shows while studying. */
  sentence: {
    /** The German sentence, its gaps in square brackets. */
    de: string
    translation: Pick<Translations, "hu">
  }
  /** A German hint shown with the sentence while studying. */
  hint?: string
}

/** A simple card as the Edit Card page shows it: its texts, front and back in Markdown. */
export type EditableSimpleCard = EditableCardBase & {
  type: "SIMPLE"
  frontText: string
  backText: string
  topic?: string
  category?: string
}

/** What "Update" sends for a vocabulary card. */
export type VocabularyEdit = {
  type: "VOCABULARY"
  word: string
  wordType?: WordType
  gender?: Gender
  forms: string[]
  translation: Translations
  examples: EditableExample[]
}

/** What "Update" sends for a sentence card: its sentence, translations and pictures. */
export type SentenceEdit = { type: "SPEECH" } & EditableSentenceCard["sentence"]

/** What "Update" sends for a simple card: its texts as typed. */
export type SimpleEdit = Omit<EditableSimpleCard, keyof EditableCardBase>

/**
 * What "Update" sends for a grammar card: its sentence with the gaps in
 * square brackets, its translation and hint as typed.
 */
export type GrammarEdit = {
  type: "GRAMMAR"
  de: string
  translation: Pick<Translations, "hu">
  hint?: string
}

/** What "Update" sends for a card, by its type. */
export type CardEdit = VocabularyEdit | SentenceEdit | SimpleEdit | GrammarEdit

/** A card as the Edit Card page shows it, by its type. */
export type EditableCard =
  | EditableVocabularyCard
  | EditableSentenceCard
  | EditableSimpleCard
  | EditableGrammarCard

/**
 * The source's card with everything the Edit Card page shows. Kept apart from
 * the `["cards", …]` lists, so refreshing a list never refetches this card.
 */
export function useCard(sourceId: string, cardId: string) {
  return useQuery({
    queryKey: ["card", sourceId, cardId],
    queryFn: () =>
      fetchApi<EditableCard>(
        `/api/card?${new URLSearchParams({ sourceId, id: cardId })}`
      ),
  })
}

/**
 * The cards of all sources and kinds that wait in review, earliest due first.
 * Loaded afresh on every visit of the page and never while it is open, which
 * would drop the learner's changes.
 */
export function useCardsInReview() {
  return useQuery({
    queryKey: ["cards-in-review"],
    queryFn: () => fetchApi<EditableCard[]>("/api/cards/in-review"),
    staleTime: Infinity,
    gcTime: 0,
  })
}

/**
 * Changes the cards the Cards In Review page lists, if it is open. When none is
 * left to approve then, the cards missing audio are counted again, as the
 * approved ones may be among them.
 */
function changeCardsInReview(
  queryClient: QueryClient,
  change: (cards: EditableCard[]) => EditableCard[]
) {
  const cards = queryClient.setQueryData<EditableCard[]>(
    ["cards-in-review"],
    (cards) => cards && change(cards)
  )
  if (cards && !cards.some((card) => card.readiness === "IN_REVIEW")) {
    void queryClient.invalidateQueries({ queryKey: ["cards-missing-audio"] })
  }
}

/**
 * The scope all saves of a card share, so they reach the server one after the
 * other: a save that starts when pictures are finished can meet another one,
 * and a card can be deleted while it is being saved.
 */
function savesOf(sourceId: string, cardId: string) {
  return { id: JSON.stringify(["save-card", sourceId, cardId]) }
}

/** Refreshes everything that shows a card or counts it, once it is saved or deleted. */
function refreshCard(
  queryClient: QueryClient,
  sourceId: string,
  cardId: string
) {
  const cardKey = ["card", sourceId, cardId]
  // Forgotten unless its page is open, which would else start with the outdated content.
  queryClient.removeQueries({ queryKey: cardKey, type: "inactive" })
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: cardKey }),
    // Forgotten, so the Cards page never shows the outdated content first.
    queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
    // The Sources page counts the cards by readiness and those that miss information.
    queryClient.invalidateQueries({ queryKey: ["sources"] }),
    // The flashcard shows the saved content.
    queryClient.invalidateQueries({ queryKey: ["study"] }),
  ])
}

/**
 * Saves the card's content as the edit says, keeping its pictures, readiness
 * and learning progress, then shows `message`, if given. A failure is reported
 * by the app's notification and changes nothing.
 */
export function useUpdateCard(
  sourceId: string,
  cardId: string,
  message?: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    scope: savesOf(sourceId, cardId),
    mutationFn: (edit: CardEdit) =>
      fetchApi<void>(
        `/api/card?${new URLSearchParams({ sourceId, id: cardId })}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(edit),
        }
      ),
    onSuccess: () => {
      if (message) toast.success(message, notice)
      return refreshCard(queryClient, sourceId, cardId)
    },
  })
}

/**
 * Saves the card's content like `useUpdateCard` and makes the card, which
 * waits in review, a reviewed one, all or nothing, then shows `message`. A
 * failure is reported by the app's notification and changes nothing.
 */
export function useApproveCard(
  sourceId: string,
  cardId: string,
  message: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    scope: savesOf(sourceId, cardId),
    mutationFn: (edit: CardEdit) =>
      fetchApi<void>(
        `/api/card/approve?${new URLSearchParams({ sourceId, id: cardId })}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(edit),
        }
      ),
    onSuccess: () => {
      toast.success(message, notice)
      // At once, so the page never offers to approve the card again.
      queryClient.setQueryData<EditableCard>(
        ["card", sourceId, cardId],
        (card) => card && { ...card, readiness: "REVIEWED" }
      )
      // The Cards In Review page marks the card and counts those left.
      changeCardsInReview(queryClient, (cards) =>
        cards.map((card) =>
          card.id === cardId ? { ...card, readiness: "REVIEWED" } : card
        )
      )
      return refreshCard(queryClient, sourceId, cardId)
    },
  })
}

/**
 * Clears the card's flag, saving `edit` with it when given, all or nothing:
 * a failure leaves the card flagged and unchanged.
 */
export function useRemoveFlag(sourceId: string, cardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    scope: savesOf(sourceId, cardId),
    mutationFn: (edit?: CardEdit) =>
      fetchApi<void>(
        `/api/card/flag?${new URLSearchParams({ sourceId, id: cardId })}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ flagged: false, edit }),
        }
      ),
    onSuccess: () => {
      toast.success("Flag removed successfully", notice)
      // Only the flag changes on the page; refetching the card would replace
      // what the learner is editing.
      queryClient.setQueryData<EditableCard>(
        ["card", sourceId, cardId],
        (card) => card && { ...card, flagged: false }
      )
      return Promise.all([
        // Forgotten, so the Cards page never shows the outdated content first.
        queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page counts the flagged cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        // The flashcard shows the saved content and the card's mark.
        queryClient.invalidateQueries({ queryKey: ["study"] }),
      ])
    },
    onError: () => {
      toast.error("Failed to remove flag", notice)
    },
  })
}

function deleteCard(sourceId: string, cardId: string) {
  return fetchApi<void>(
    `/api/card?${new URLSearchParams({ sourceId, id: cardId })}`,
    { method: "DELETE" }
  )
}

/**
 * Deletes the card for good, with its learning history, then goes back to the
 * page it was opened from with `returnAfterDelete`, else to the source's Cards
 * page in place of this page. A failure is reported by the app's notification
 * and the page stays.
 */
export function useDeleteCard(sourceId: string, cardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => deleteCard(sourceId, cardId),
    onSuccess: () => {
      toast.success("Card deleted successfully", notice)
      if (window.history.state?.backAfterDelete) {
        window.history.back()
      } else {
        navigate(cardsPagePath(sourceId), { replace: true })
      }
      queryClient.removeQueries({ queryKey: ["card", sourceId, cardId] })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page and the source's own page count its cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        // A deleted card is no longer studied or counted as due.
        queryClient.invalidateQueries({ queryKey: ["study"] }),
      ])
    },
  })
}

/**
 * Deletes the card for good, with its learning history, and takes it off the
 * Cards In Review page, where the other cards keep their changes. It waits for
 * a save of the card that is still running. A failure is reported by the app's
 * notification and the card stays.
 */
export function useDeleteReviewCard(sourceId: string, cardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    scope: savesOf(sourceId, cardId),
    mutationFn: () => deleteCard(sourceId, cardId),
    onSuccess: () => {
      toast.success("Card deleted", notice)
      changeCardsInReview(queryClient, (cards) =>
        cards.filter((card) => card.id !== cardId)
      )
      return refreshCard(queryClient, sourceId, cardId)
    },
  })
}

/** What can be done with the selected cards: its route, and the message once it is done to `count` cards. */
const cardActions = {
  delete: {
    path: "/api/cards/delete",
    done: (count: number) => `${count} card(s) deleted`,
  },
  "delete-audio": {
    path: "/api/cards/delete-audio",
    done: (count: number) => `Audio deleted for ${count} card(s)`,
  },
  "mark-known": {
    path: "/api/cards/mark-known",
    done: (count: number) => `${count} card(s) marked as known`,
  },
  "move-to-draft": {
    path: "/api/cards/move-to-draft",
    done: (count: number) => `${count} card(s) moved to draft`,
  },
}

type CardAction = keyof typeof cardActions

/**
 * Applies the action to the cards of the source, all or nothing. A card that
 * no longer exists does not stop the others and is counted all the same. A
 * failure is reported by the app's notification.
 */
export function useChangeCards(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ action, ids }: { action: CardAction; ids: string[] }) =>
      fetchApi<void>(cardActions[action].path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      }),
    onSuccess: (_, { action, ids }) => {
      toast.success(cardActions[action].done(ids.length), notice)
      queryClient.removeQueries({ queryKey: ["card", sourceId] })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page and the source's own page count its cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        // The cards may no longer be studied, counted as due or heard.
        queryClient.invalidateQueries({ queryKey: ["study"] }),
      ])
    },
  })
}

/** How an import went: how many cards were saved and how many were not. */
export type ImportResult = { imported: number; failed: number }

/**
 * Saves the cards to the source as drafts, one request per card, so a card
 * that cannot be saved does not stop the others. A card whose id the source
 * already has for that card type gets the new content and keeps its readiness
 * and learning history; an id of another source's or type's card fails. It
 * never fails as a whole:
 * the result says how many cards failed, and the learner is told so.
 */
export function useImportCards(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      type,
      cards,
    }: {
      type: CardType
      cards: CardEntry[]
    }): Promise<ImportResult> => {
      let failed = 0
      for (const card of cards) {
        // A card's own "sourceId" or "type" is not one of its fields, and the
        // request's would replace it, so such a card fails instead.
        if ("sourceId" in card || "type" in card) {
          failed += 1
          continue
        }
        try {
          await fetchApi("/api/cards", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sourceId, type, ...card }),
          })
        } catch {
          failed += 1
        }
      }
      return { imported: cards.length - failed, failed }
    },
    onSuccess: ({ imported, failed }) => {
      const total = imported + failed
      if (failed) {
        toast.error(`Failed to import ${failed} of ${total} cards`, notice)
      } else {
        toast.success(`Imported ${total} cards as drafts`, notice)
      }
    },
    onSettled: () =>
      Promise.all([
        // The Sources page and the source's own page count its cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        // Forgotten, so the Cards page never shows a list without the imported content first.
        queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
      ]),
  })
}
