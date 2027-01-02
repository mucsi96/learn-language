import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react"
import {
  type Decision,
  useImportAnother,
  useSaveDecision,
  useUndoDecision,
  type WaitingWord,
  type WordQueue,
} from "./api"

/** How far saving a decision, or undoing it, has come. */
type SaveStatus = "saving" | "saved" | "failed" | "undoing" | "undoFailed"

type MadeDecision = {
  /** Its own, as a word can be decided again while undoing it is being saved. */
  id: number
  wordId: number
  decision: Decision
  status: SaveStatus
  /** Whether saving it succeeded, once that is known. */
  saved: Promise<boolean>
}

type TriageEvent =
  | { type: "decided"; made: Omit<MadeDecision, "status"> }
  | { type: "settled"; id: number; status: "saved" | "failed" }
  | { type: "undoing"; id: number }
  | { type: "undone"; id: number }
  | { type: "undoFailed"; id: number }

function decisionsAfter(
  decisions: MadeDecision[],
  event: TriageEvent
): MadeDecision[] {
  const withStatus = (id: number, status: SaveStatus) =>
    decisions.map((made) => (made.id === id ? { ...made, status } : made))
  switch (event.type) {
    case "decided":
      return [...decisions, { ...event.made, status: "saving" }]
    case "settled":
      // One that is being undone already stays so.
      return decisions.map((made) =>
        made.id === event.id && made.status === "saving"
          ? { ...made, status: event.status }
          : made
      )
    case "undoing":
    case "undoFailed":
      return withStatus(event.id, event.type)
    case "undone":
      return decisions.filter(({ id }) => id !== event.id)
  }
}

/** Whether the word of a decision is decided. Once the learner undoes it, it is not. */
const counts = ({ status }: MadeDecision) =>
  status !== "undoing" && status !== "undoFailed"

/**
 * The learner's way through the words of `queue`, which wait at the source
 * `sourceId`. A decision counts at once, on top of those in `queue`, and is saved
 * in the background; one that fails goes on counting, and its word is not asked
 * again until the learner undoes it or imports another list. The decisions made
 * here, the only ones to undo, belong to this `queue`: one that was read later has
 * them already.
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
  const nextId = useRef(0)
  const [isImportingAnother, setIsImportingAnother] = useState(false)
  const { mutateAsync: save } = useSaveDecision(sourceId)
  const { mutateAsync: takeBack } = useUndoDecision(sourceId)
  const { mutateAsync: goOnFromDecisions } = useImportAnother(sourceId)

  const counting = decisions.filter(counts)
  const latest = counting.at(-1)
  const decidedIds = new Set(counting.map(({ wordId }) => wordId))
  const wordsLeft = queue.waiting.filter(({ id }) => !decidedIds.has(id))
  const countOf = (status: SaveStatus) =>
    decisions.filter((made) => made.status === status).length
  const isSaving = countOf("saving") + countOf("undoing") > 0
  const unsavedCount = countOf("failed") + countOf("undoFailed")
  const countAs = (decision: Decision) =>
    counting.filter((made) => made.decision === decision).length
  const knownCount = queue.known + countAs("KNOWN")
  const newCardCount = queue.newCards + countAs("LEARN")
  const decidedCount = knownCount + newCardCount

  function decide({ id: wordId }: WaitingWord, decision: Decision) {
    const id = nextId.current++
    const saved = save({ wordId, decision }).then(
      () => true,
      // The learner has been told why, as of every failed request.
      () => false
    )
    dispatch({ type: "decided", made: { id, wordId, decision, saved } })
    void saved.then((isSaved) =>
      dispatch({ type: "settled", id, status: isSaved ? "saved" : "failed" })
    )
  }

  function undo() {
    if (!latest) return
    const { id, wordId, decision, status, saved } = latest
    if (status === "failed") {
      dispatch({ type: "undone", id })
      return
    }
    dispatch({ type: "undoing", id })
    takeBack({ wordId, decision, saved }).then(
      () => dispatch({ type: "undone", id }),
      // The learner has been told why.
      () => dispatch({ type: "undoFailed", id })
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
    /** Whether there is a decision to undo. */
    canUndo: latest !== undefined,
    /** Takes back the latest decision, so that its word is the next one again. */
    undo,
    /** From asking for another list until the page goes on with another queue. */
    isImportingAnother,
    /**
     * Finishes the triage once nothing is being saved, or goes on with the words
     * of decisions that could not be saved.
     */
    importAnother: () => setIsImportingAnother(true),
  }
}
