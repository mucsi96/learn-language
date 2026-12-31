import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { saveCardVoices, type VoiceChoice } from "@/card-voices/api"
import { fetchApi, fetchFile, fetchFound } from "@/lib/api"
import { notice } from "@/lib/notice"
import { saveFile } from "@/lib/save-file"
import type { SourceGroup } from "@/source-groups/api"

/** A source's study session of one learner day. */
export type StudySession = { id: string }

/** A simple card as the study page shows it. */
export type SimpleStudyCard = {
  type: "SIMPLE"
  id: string
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  frontText: string
  backText: string
  topic?: string
  category?: string
  /** Whether the learner practises typing the answer. */
  typingPractice: boolean
  /** Whether there is a model to check a typed answer with. */
  answerCheckAvailable: boolean
}

/** The part of speech of a vocabulary card's word. */
export type WordType =
  | "VERB"
  | "ADJECTIVE"
  | "ADVERB"
  | "PRONOUN"
  | "PREPOSITION"
  | "CONJUNCTION"
  | "INTERJECTION"
  | "ARTICLE"
  | "NUMERAL"
  | "DETERMINER"
  | "NOUN"
  | "EXPRESSION"
  | "OTHER"

/** The grammatical gender of a vocabulary card's German word. */
export type Gender = "MASCULINE" | "FEMININE" | "NEUTER"

/** A vocabulary card as the study page shows it. */
export type VocabularyStudyCard = {
  type: "VOCABULARY"
  id: string
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  /** The German word. */
  word: string
  hungarian?: string
  wordType?: WordType
  gender?: Gender
  forms: string[]
  /** The chosen example, if the card has one. */
  example?: StudyExample
}

/** The sentence a vocabulary, sentence or grammar card shows. */
export type StudyExample = {
  german: string
  hungarian?: string
  /** The sentence's favourite pictures. */
  pictureIds: string[]
}

/** A sentence card as the study page shows it. */
export type SpeechStudyCard = {
  type: "SPEECH"
  id: string
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  /** The chosen sentence, if the card has one. */
  example?: StudyExample
}

/** A grammar card as the study page shows it. */
export type GrammarStudyCard = {
  type: "GRAMMAR"
  id: string
  /** Whether the learner marked it for a closer look. */
  flagged: boolean
  /** The chosen sentence, if the card has one, its gaps in square brackets. */
  example?: StudyExample
  /** The name of the grammar topic the card trains. */
  grammarTopic?: string
  hint?: string
}

/** A card as the study page shows it, by its type. */
export type StudyCard =
  SimpleStudyCard | VocabularyStudyCard | SpeechStudyCard | GrammarStudyCard

/**
 * A person of a session studied together: whose turn a card is, or whose
 * results its figures are.
 */
export type Turn =
  { person: "LEARNER" } | { person: "PARTNER"; id: number; name: string }

/** A card left in the session, with its learning state. */
export type QueuedCard = { id: string; state: LearningState }

/** A text of a card with the identifier of the audio that reads it. */
export type SpokenText = { id: string; text: string }

/** What is read aloud of a card's sides, in this order; nothing of a silent side. */
export type CardAudio = { front: SpokenText[]; back: SpokenText[] }

/** The card to study next, with whose turn it is and the cards left. */
export type NextCard = StudyCard & {
  audio: CardAudio
  /** Whether it has a text that can be read aloud, also without audio. */
  hasSpokenText: boolean
  /** `null` when studying alone. */
  turn: Turn | null
  /** Every card left in the session in its order, this one first. */
  queue: QueuedCard[]
}

/**
 * The learner's day around `now` in the browser's time zone: from its
 * midnight to the next one.
 */
export function learnerDay(now: Date): { dayStart: Date; dayEnd: Date } {
  return {
    dayStart: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    dayEnd: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
  }
}

/** Where a card is in its learning. */
export type LearningState = "new" | "learning" | "review" | "relearning"

/** How many cards are in each learning state. */
export type StateCounts = Record<LearningState, number>

/** A source with how many of its cards are due today. */
export type SourceDueCounts = {
  id: string
  name: string
  /** `null` when the source belongs to no group. */
  group: SourceGroup | null
  due: StateCounts
}

const dueCountsKey = ["study", "due-counts"]

/**
 * Every source, in ascending order of identifier, with its cards due by the
 * end of the learner's day counted by learning state. Asked afresh on every
 * mount, so the counts follow the gradings made since.
 */
export function useDueCounts() {
  return useQuery({
    queryKey: dueCountsKey,
    queryFn: () => {
      const { dayStart, dayEnd } = learnerDay(new Date())
      const query = new URLSearchParams({
        dayStart: dayStart.toISOString(),
        dayEnd: dayEnd.toISOString(),
      })
      return fetchApi<SourceDueCounts[]>(`/api/study/due-counts?${query}`)
    },
    staleTime: 0,
    refetchOnMount: "always",
  })
}

/** The source's study session of the learner's day, or `null` if none was started. */
export function useTodaySession(sourceId: string) {
  return useQuery({
    queryKey: sessionKey(sourceId),
    queryFn: () => {
      const query = new URLSearchParams({
        sourceId,
        dayStart: learnerDay(new Date()).dayStart.toISOString(),
      })
      return fetchApi<StudySession | null>(`/api/study/sessions/today?${query}`)
    },
  })
}

/** A new card as the preview shows it, by its type. */
export type IntroducedCard =
  | { type: "SIMPLE"; id: string; frontText: string; backText: string }
  | {
      type: "VOCABULARY"
      id: string
      /** The German word. */
      word: string
      hungarian?: string
      english?: string
      /** Every example, chosen or not. */
      examples: IntroducedText[]
    }
  | {
      type: "SPEECH"
      id: string
      /** Every sentence, chosen or not. */
      examples: IntroducedText[]
    }
  | {
      type: "GRAMMAR"
      id: string
      /** Every sentence, chosen or not, its gaps in square brackets. */
      examples: IntroducedText[]
    }

/** A German word or sentence of a previewed card with its translations. */
export type IntroducedText = {
  german: string
  hungarian?: string
  english?: string
}

/** A session the learner opened, with the new cards to preview first, if any. */
export type OpenedSession = { sessionId: string; newCards: IntroducedCard[] }

/**
 * Opens the source's study session of the learner's day: the `known` one, or
 * with `null` one it starts. A started session is remembered at once, so it can
 * be continued even when its new cards cannot be loaded.
 */
export function useOpenSession(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (known: StudySession | null): Promise<OpenedSession> => {
      const session = known ?? (await startSession(sourceId))
      queryClient.setQueryData(sessionKey(sourceId), session)
      return {
        sessionId: session.id,
        newCards: await fetchIntroduction(session.id),
      }
    },
  })
}

/**
 * Starts the source's study session of the learner's day; when one was
 * already started that day, the server gives that one.
 */
function startSession(sourceId: string): Promise<StudySession> {
  const { dayStart, dayEnd } = learnerDay(new Date())
  return fetchApi<StudySession>("/api/study/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sourceId,
      dayStart: dayStart.toISOString(),
      dayEnd: dayEnd.toISOString(),
    }),
  })
}

/**
 * Has those of the cards that are the source's and ready to study join its
 * session of the learner's day, if it has one, as far as its limits leave room.
 * A failure is not reported, as the cards can still be part of the next session.
 */
export function useJoinTodaySession() {
  return useMutation({
    mutationFn: (joining: { sourceId: string; cardIds: string[] }) =>
      fetchApi<void>("/api/study/sessions/today/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...joining,
          dayStart: learnerDay(new Date()).dayStart.toISOString(),
        }),
      }),
    meta: { silent: true },
  })
}

/**
 * Discards the study sessions of every source. Once done, what is known of any
 * session and the due counts are forgotten, so no page shows them outdated,
 * not even while it asks afresh.
 */
export function useDiscardSessions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      fetchApi<void>("/api/study/sessions", { method: "DELETE" }),
    onSuccess: () => queryClient.resetQueries({ queryKey: ["study"] }),
  })
}

/** The session's new cards to preview; none when it is studied directly. */
function fetchIntroduction(sessionId: string): Promise<IntroducedCard[]> {
  const query = new URLSearchParams({
    dueBefore: learnerDay(new Date()).dayEnd.toISOString(),
  })
  return fetchApi<IntroducedCard[]>(
    `/api/study/sessions/${encodeURIComponent(sessionId)}/introduction?${query}`
  )
}

/**
 * The session's card to study next: the first in its order that is ready and
 * due before the end of the learner's day, or `null` when none is left, also
 * because the session was discarded. Never shown from an earlier visit, as the
 * card or its source may have changed since.
 */
export function useNextCard(sourceId: string, sessionId: string) {
  return useQuery({
    queryKey: nextCardKey(sourceId, sessionId),
    queryFn: () => {
      const query = new URLSearchParams({
        dueBefore: learnerDay(new Date()).dayEnd.toISOString(),
      })
      return fetchFound<NextCard>(
        `/api/study/sessions/${encodeURIComponent(sessionId)}/next-card?${query}`
      )
    },
    gcTime: 0,
    staleTime: 0,
    // The card on screen stays until the learner is done with it.
    refetchOnWindowFocus: false,
  })
}

/** How long the session's cards took, and how many went well. */
export type SessionFigures = {
  /** Whose results these are; `null` for the whole session. */
  who: Turn | null
  /** From the first time each card was answered that day. */
  totalTimeMs: number
  averageTimeMs: number
  good: number
  struggled: number
  /** The share of good cards, in whole percents. */
  accuracy: number
}

/**
 * How the session went on the learner's day, one entry per block of figures,
 * none when the session was discarded.
 * Asked afresh on every mount, never shown from an earlier visit, and left as
 * it is while on screen.
 */
export function useSessionStatistics(sourceId: string, sessionId: string) {
  return useQuery({
    queryKey: [...sessionKey(sourceId), sessionId, "statistics"],
    queryFn: async () => {
      const query = new URLSearchParams({
        dayStart: learnerDay(new Date()).dayStart.toISOString(),
      })
      const figures = await fetchFound<SessionFigures[]>(
        `/api/study/sessions/${encodeURIComponent(sessionId)}/statistics?${query}`
      )
      return figures ?? []
    },
    gcTime: 0,
    staleTime: Infinity,
  })
}

/**
 * Downloads a PDF of the cards struggled with in the session on the learner's
 * day, made afresh each time. After studying together each person has pages of
 * their own, the learner's with the name given here. Nothing is downloaded when
 * no such card is left.
 */
export function useExportStruggledCards(sessionId: string) {
  return useMutation({
    mutationFn: (learnerName: string) =>
      fetchFile(
        `/api/study/sessions/${encodeURIComponent(sessionId)}/struggled-cards-export`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dayStart: learnerDay(new Date()).dayStart.toISOString(),
            learnerName,
          }),
        }
      ),
    onSuccess: (pdf) => {
      if (pdf !== undefined) saveFile(pdf, "struggled-cards.pdf")
    },
  })
}

/**
 * How many of the source's cards are suggested as known. Asked afresh on every
 * mount, never shown from an earlier visit, and again whenever the source's
 * cards change.
 */
export function useSuggestedKnownCount(sourceId: string) {
  return useQuery({
    queryKey: ["cards", sourceId, "suggested-known"],
    queryFn: async () => {
      const query = new URLSearchParams({ sourceId })
      const { count } = await fetchApi<{ count: number }>(
        `/api/cards/suggested-known?${query}`
      )
      return count
    },
    gcTime: 0,
  })
}

/**
 * Marks every card of the source that is suggested as known at that moment as
 * known, and tells the learner how many there were, if any. Once done, the
 * number of suggested cards is forgotten and asked afresh. A failure is reported
 * by the app's notification and changes nothing.
 */
export function useMarkSuggestedKnown(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      fetchApi<{ marked: number }>("/api/cards/mark-suggested-known", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId }),
      }),
    onSuccess: ({ marked }) => {
      if (marked > 0) {
        toast.success(`${countWords(marked)} marked as known`, notice)
      }
      return Promise.all([
        queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page and the source's own page count its cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        // Known cards are no longer counted as due.
        queryClient.invalidateQueries({ queryKey: dueCountsKey }),
      ])
    },
  })
}

/** A number of words, such as "1 word" or "2 words". */
export function countWords(count: number): string {
  return `${count} ${count === 1 ? "word" : "words"}`
}

/** How AI judged a typed answer. */
export type AnswerVerdict =
  | { correct: true }
  | {
      correct: false
      /** What is wrong, as the model wrote it, if it did. */
      explanation?: string
    }

/**
 * Has AI judge the typed `answer` to a card once `enabled`: once for each time
 * a component using it is mounted, and never again by itself, as every check is
 * paid for. Only that component gets the verdict, however late it arrives. A
 * failure is reported by the app's notification.
 */
export function useAnswerCheck({
  sourceId,
  cardId,
  answer,
  enabled,
}: {
  sourceId: string
  cardId: string
  answer: string
  enabled: boolean
}) {
  const [checkId] = useState(() => crypto.randomUUID())
  return useQuery({
    queryKey: ["answer-check", checkId],
    queryFn: () => {
      const query = new URLSearchParams({ sourceId, id: cardId })
      return fetchApi<AnswerVerdict>(`/api/card/answer-check?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      })
    },
    enabled,
    gcTime: 0,
    staleTime: Infinity,
    // A failed check counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

/** How the learner remembered a card: they did not know it, or they did. */
export type Grade = "INCORRECT" | "CORRECT"

/**
 * Grades a studied card, which moves it to the back of the session. Once
 * saved, the next card is fetched afresh, so it starts hidden behind the
 * loading placeholder, and the Cards page's lists and the home page's due
 * counts show the card's new schedule.
 */
export function useGradeCard(sourceId: string, sessionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      card,
      ...grading
    }: {
      card: NextCard
      grade: Grade
      /** Milliseconds from the card being shown to its answer last revealed. */
      revealDurationMs: number
    }) =>
      fetchApi<void>(
        `/api/study/sessions/${encodeURIComponent(sessionId)}/grades`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...grading,
            cardId: card.id,
            // Whose turn it was, for when the session was discarded meanwhile.
            learningPartnerId:
              card.turn?.person === "PARTNER" ? card.turn.id : null,
          }),
        }
      ),
    onSuccess: () =>
      Promise.all([
        queryClient.resetQueries({
          queryKey: nextCardKey(sourceId, sessionId),
        }),
        // Forgotten, so the Cards page never shows the outdated history first.
        queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page shows how far along the source's cards are.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
        queryClient.invalidateQueries({ queryKey: dueCountsKey }),
      ]),
  })
}

/**
 * Skips a card without grading it, which moves it to the back of the
 * session. Once saved, the next card is fetched afresh, so it starts hidden
 * behind the loading placeholder, even when it is the same card again.
 */
export function useSkipCard(sourceId: string, sessionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (cardId: string) =>
      fetchApi<void>(
        `/api/study/sessions/${encodeURIComponent(sessionId)}/skips`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cardId }),
        }
      ),
    onSuccess: () =>
      queryClient.resetQueries({ queryKey: nextCardKey(sourceId, sessionId) }),
  })
}

/**
 * Has a card read by the chosen voices from now on. Once saved, the next card,
 * which is this one again, is fetched afresh, so it starts anew behind the
 * loading placeholder.
 */
export function useSaveCardVoices(sourceId: string, sessionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ cardId, choice }: { cardId: string; choice: VoiceChoice }) =>
      saveCardVoices(sourceId, cardId, choice),
    onSuccess: () =>
      queryClient.resetQueries({ queryKey: nextCardKey(sourceId, sessionId) }),
  })
}

/**
 * Flags a card or clears its flag. Flagging is no grading, so once saved the
 * shown card only takes its new mark and stays where it is; the card's own
 * page, the Cards page's lists and the Sources page's counts show it afresh.
 */
export function useFlagCard(sourceId: string, sessionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, flagged }: { id: string; flagged: boolean }) => {
      const query = new URLSearchParams({ sourceId, id })
      return fetchApi<void>(`/api/card/flag?${query}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flagged }),
      })
    },
    onSuccess: (_, { id, flagged }) => {
      queryClient.setQueryData<NextCard | null>(
        nextCardKey(sourceId, sessionId),
        (card) => (card?.id === id ? { ...card, flagged } : card)
      )
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["card", sourceId, id] }),
        // Forgotten, so the flagged view never shows the outdated flags first.
        queryClient.resetQueries({ queryKey: ["cards", sourceId] }),
        // The Sources page counts the flagged cards.
        queryClient.invalidateQueries({ queryKey: ["sources"] }),
      ])
    },
  })
}

function sessionKey(sourceId: string) {
  return ["study", sourceId, "session"]
}

function nextCardKey(sourceId: string, sessionId: string) {
  return [...sessionKey(sourceId), sessionId, "next-card"]
}
