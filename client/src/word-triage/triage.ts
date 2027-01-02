import { useReducer } from "react"
import { type Decision, useSaveDecision, type WaitingWord } from "./api"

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
 * The learner's way through `words`, which wait at the source `sourceId`. A
 * decision counts at once and is saved in the background; one that fails goes on
 * counting, and its word is not asked again here.
 */
export function useTriage(sourceId: string, words: WaitingWord[]) {
  const [decisions, dispatch] = useReducer(decisionsAfter, [])
  const { mutateAsync: save } = useSaveDecision(sourceId)

  const decidedIds = new Set(decisions.map(({ wordId }) => wordId))
  const wordsLeft = words.filter(({ id }) => !decidedIds.has(id))
  const countOf = (status: SaveStatus) =>
    decisions.filter((made) => made.status === status).length

  function decide({ id: wordId }: WaitingWord, decision: Decision) {
    dispatch({ type: "decided", wordId, decision })
    save({ wordId, decision }).then(
      () => dispatch({ type: "settled", wordId, status: "saved" }),
      // The learner has been told why, as of every failed request.
      () => dispatch({ type: "settled", wordId, status: "failed" })
    )
  }

  return {
    /** The words without a decision, the next one first. */
    wordsLeft,
    knownCount: decisions.filter(({ decision }) => decision === "KNOWN").length,
    /** The share of decided words in all, in whole percent. */
    progress: Math.round(
      (100 * decisions.length) / (decisions.length + wordsLeft.length)
    ),
    isSaving: countOf("saving") > 0,
    unsavedCount: countOf("failed"),
    isAllSaved: decisions.length > 0 && countOf("saved") === decisions.length,
    decide,
  }
}
