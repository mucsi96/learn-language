import { cardsPagePath } from "@/cards/api"
import { AppLink } from "@/components/nav-link"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { useTriage } from "./triage"
import { WordCard } from "./WordCard"

/**
 * Takes the learner through the words of `queue`, which wait at the source
 * `sourceId`, one by one, and sums up the decisions after the last one. From there
 * the learner goes on to another list, which finishes the triage.
 */
export function TriageDeck(props: Parameters<typeof useTriage>[0]) {
  const triage = useTriage(props)
  const [next, ...follow] = triage.wordsLeft

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      {next ? (
        <>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
            <p>Known: {triage.knownCount}</p>
            <p>New cards: {triage.newCardCount}</p>
            <p>Remaining: {triage.wordsLeft.length}</p>
          </div>
          <Progress aria-label="Triage progress" value={triage.progress} />
          <WordCard
            word={next}
            follow={follow}
            onDecide={(decision) => triage.decide(next, decision)}
            onUndo={triage.undo}
          />
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              aria-label="I know this word"
              onClick={() => triage.decide(next, "KNOWN")}
            >
              I know this
            </Button>
            <Button
              variant="ghost"
              title="Undo (Backspace)"
              disabled={!triage.canUndo}
              // So that the focus stays when the last decision is undone.
              focusableWhenDisabled
              className="aria-disabled:opacity-50"
              onClick={triage.undo}
            >
              Undo last decision
            </Button>
            <Button
              aria-label="Add as new card"
              onClick={() => triage.decide(next, "LEARN")}
            >
              Learn it
            </Button>
          </div>
          <p className="text-center text-sm text-balance text-muted-foreground">
            Tap the card or press Enter to flip it. Swipe, or use ← / K for
            known, → / N for a new card, ⌫ to undo.
          </p>
        </>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Triage complete</EmptyTitle>
            <EmptyDescription>
              Marked as known: {triage.knownCount} · Draft cards created:{" "}
              {triage.newCardCount}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <AppLink
              href={cardsPagePath(props.sourceId, "draft")}
              className={buttonVariants()}
            >
              Review draft cards
            </AppLink>
            <Button
              variant="outline"
              disabled={triage.isImportingAnother}
              // So that the focus stays.
              focusableWhenDisabled
              className="aria-disabled:opacity-50"
              onClick={triage.importAnother}
            >
              {triage.isImportingAnother && (
                <Spinner data-icon="inline-start" aria-hidden />
              )}
              Import another list
            </Button>
          </EmptyContent>
        </Empty>
      )}
      <SaveState {...triage} />
    </div>
  )
}

/** Whether the decisions are saved. Only those that are not are read out, not every word's. */
function SaveState({
  isSaving,
  isAllSaved,
  unsavedCount,
}: {
  isSaving: boolean
  isAllSaved: boolean
  unsavedCount: number
}) {
  return (
    <div className="flex min-h-5 flex-wrap justify-center gap-x-4 text-sm text-muted-foreground">
      {isSaving && <p>Saving decisions…</p>}
      {isAllSaved && <p>All decisions saved</p>}
      {/* Always there, as screen readers announce only what changes in it. */}
      <p role="status" className="text-destructive-soft empty:sr-only">
        {unsavedCount > 0 && `Unsaved decisions: ${unsavedCount}`}
      </p>
    </div>
  )
}
