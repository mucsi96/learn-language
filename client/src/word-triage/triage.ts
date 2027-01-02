import { useEffect, useEffectEvent, useReducer, useState } from "react"
import {
  type Decision,
  useImportAnother,
  useSaveDecision,
  type WaitingWord,
  type WordQueue,
} from "./api"

/** How far saving a decision has come. */
type SaveStatus = "saving" | "saved" | "failed"

type MadeDecision = { wordId: number; decision: Decision; status: SaveStatus }

type TriageEvent =
  | { type: "decided"; wordId: number; decision: Decision }
  | { type: "settled"; wordId: number; status: "saved" | "failed" }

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
  }
}

/**
 * The learner's way through the words of `queue`, which wait at the source
 * `sourceId`. A decision counts at once, on top of those in `queue`, and is saved
 * in the background; one that fails goes on counting, and its word is not asked
 * again until the learner imports another list. The decisions made here belong to
 * this `queue`: one that was read later has them already.
 */
export function useTriage({
  sourceId,
  queue,
  onFinished,
}: {
  sourceId: string
  queue: WordQueue
  /** Called when the triage is finished. */
  onFinished: () => void
}) {
  const [decisions, dispatch] = useReducer(decisionsAfter, [])
  const [isImportingAnother, setIsImportingAnother] = useState(false)
  const { mutateAsync: save } = useSaveDecision(sourceId)
  const { mutateAsync: goOnFromDecisions } = useImportAnother(sourceId)

  const decidedIds = new Set(decisions.map(({ wordId }) => wordId))
  const wordsLeft = queue.waiting.filter(({ id }) => !decidedIds.has(id))
  const countOf = (status: SaveStatus) =>
    decisions.filter((made) => made.status === status).length
  const isSaving = countOf("saving") > 0
  const unsavedCount = countOf("failed")
  const countAs = (decision: Decision) =>
    decisions.filter((made) => made.decision === decision).length
  const knownCount = queue.known + countAs("KNOWN")
  const newCardCount = queue.newCards + countAs("LEARN")
  const decidedCount = knownCount + newCardCount

  function decide({ id: wordId }: WaitingWord, decision: Decision) {
    dispatch({ type: "decided", wordId, decision })
    save({ wordId, decision }).then(
      () => dispatch({ type: "settled", wordId, status: "saved" }),
      // The learner has been told why, as of every failed request.
      () => dispatch({ type: "settled", wordId, status: "failed" })
    )
  }

  const leaveDecisions = useEffectEvent(() =>
    goOnFromDecisions({ hasUnsaved: unsavedCount > 0 })
  )
  const goOn = useEffectEvent(({ isFinished }: { isFinished: boolean }) => {
    if (isFinished) onFinished()
  })
  // Before the last decision is saved, its word would still wait.
  useEffect(() => {
    if (isImportingAnother && !isSaving) {
      // The learner has been told of a failure, and can ask for it again.
      void leaveDecisions().then(goOn, () => setIsImportingAnother(false))
    }
  }, [isImportingAnother, isSaving])

  return {
    /** The words without a decision, the next one first. */
    wordsLeft,
    knownCount,
    newCardCount,
    /** The share of decided words in all, in whole percent. */
    progress: Math.round(
      (100 * decidedCount) / (decidedCount + wordsLeft.length)
    ),
    isSaving,
    unsavedCount,
    isAllSaved: decidedCount > 0 && !isSaving && unsavedCount === 0,
    decide,
    /** From asking for another list until the page goes on with another queue. */
    isImportingAnother,
    /**
     * Finishes the triage once nothing is being saved, or goes on with the words
     * of decisions that could not be saved.
     */
    importAnother: () => setIsImportingAnother(true),
  }
}
