import { useEffect, useEffectEvent, useReducer, useState } from "react"
import { toast } from "sonner"
import { notice } from "@/lib/notice"
import { type Decision, useSaveDecision, type WaitingWord } from "./api"

/** How far saving a decision has come. */
type SaveStatus = "saving" | "saved" | "failed"

type MadeDecision = { wordId: number; decision: Decision; status: SaveStatus }

type TriageEvent =
  | { type: "decided"; wordId: number; decision: Decision }
  | { type: "settled"; wordId: number; status: "saved" | "failed" }
  | { type: "failedForgotten" }
  | { type: "startedAfresh" }

function decisionsAfter(
  decisions: MadeDecision[],
  event: TriageEvent
): MadeDecision[] {
  switch (event.type) {
    case "decided": {
      const { wordId, decision } = event
      return [...decisions, { wordId, decision, status: "saving" }]
    }
    case "settled":
      return decisions.map((made) =>
        made.wordId === event.wordId ? { ...made, status: event.status } : made
      )
    case "failedForgotten":
      return decisions.filter(({ status }) => status !== "failed")
    case "startedAfresh":
      return []
  }
}

/**
 * The learner's way through `words`, which wait at the source `sourceId`. A
 * decision counts at once and is saved in the background; one that fails goes on
 * counting, and its word is not asked again until the learner imports another
 * list.
 */
export function useTriage({
  sourceId,
  words,
  onReadAgain,
  onStartAfresh,
}: {
  sourceId: string
  words: WaitingWord[]
  /** Reads `words` again. Gives those that wait now, or `null` when it failed. */
  onReadAgain: () => Promise<WaitingWord[] | null>
  /** Called when the decisions made so far no longer matter. */
  onStartAfresh: () => void
}) {
  const [decisions, dispatch] = useReducer(decisionsAfter, [])
  const [isImportingAnother, setIsImportingAnother] = useState(false)
  const { mutateAsync: save } = useSaveDecision(sourceId)

  const decidedIds = new Set(decisions.map(({ wordId }) => wordId))
  const wordsLeft = words.filter(({ id }) => !decidedIds.has(id))
  const countOf = (status: SaveStatus) =>
    decisions.filter((made) => made.status === status).length
  const isSaving = countOf("saving") > 0
  const unsavedCount = countOf("failed")
  const countAs = (decision: Decision) =>
    decisions.filter((made) => made.decision === decision).length

  function decide({ id: wordId }: WaitingWord, decision: Decision) {
    dispatch({ type: "decided", wordId, decision })
    save({ wordId, decision }).then(
      () => dispatch({ type: "settled", wordId, status: "saved" }),
      // The learner has been told why, as of every failed request.
      () => dispatch({ type: "settled", wordId, status: "failed" })
    )
  }

  const readAgain = useEffectEvent(onReadAgain)
  const goOn = useEffectEvent((waiting: WaitingWord[] | null) => {
    // The learner has been told of a failure, and can ask for it again.
    if (waiting) {
      if (unsavedCount > 0) {
        toast.info(
          "Some decisions were not saved. The words still waiting are back in the deck.",
          notice
        )
      }
      if (unsavedCount > 0 && waiting.length > 0) {
        dispatch({ type: "failedForgotten" })
      } else {
        dispatch({ type: "startedAfresh" })
        onStartAfresh()
      }
    }
    setIsImportingAnother(false)
  })
  // Read before the last decision is saved, its word would still wait.
  useEffect(() => {
    if (isImportingAnother && !isSaving) void readAgain().then(goOn)
  }, [isImportingAnother, isSaving])

  return {
    /** The words without a decision, the next one first. */
    wordsLeft,
    knownCount: countAs("KNOWN"),
    newCardCount: countAs("LEARN"),
    /** The share of decided words in all, in whole percent. */
    progress: Math.round(
      (100 * decisions.length) / (decisions.length + wordsLeft.length)
    ),
    isSaving,
    unsavedCount,
    isAllSaved: decisions.length > 0 && countOf("saved") === decisions.length,
    decide,
    /** From asking for another list until the words have been read again. */
    isImportingAnother,
    /**
     * Goes on to the next list once all is saved, or to the words of decisions
     * that could not be saved.
     */
    importAnother: () => setIsImportingAnother(true),
  }
}
