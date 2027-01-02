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
import type { WaitingWord } from "./api"
import { useTriage } from "./triage"

/**
 * Takes the learner through `words`, which wait at the source `sourceId`, one by
 * one, and sums up the decisions after the last one. From there the learner goes
 * on to another list, for which the words are read again.
 */
export function TriageDeck(props: Parameters<typeof useTriage>[0]) {
  const triage = useTriage(props)
  const next = triage.wordsLeft.at(0)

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
          <NextWord word={next} />
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              aria-label="I know this word"
              onClick={() => triage.decide(next, "KNOWN")}
            >
              I know this
            </Button>
            <Button
              aria-label="Add as new card"
              onClick={() => triage.decide(next, "LEARN")}
            >
              Learn it
            </Button>
          </div>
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

/** The word to decide on. It is read out when it changes, as the focus stays where it is. */
function NextWord({ word: { lemma, sentence } }: { word: WaitingWord }) {
  return (
    <div
      aria-live="polite"
      className="flex min-h-40 flex-col justify-center gap-3 rounded-xl border bg-card p-4 text-center text-card-foreground sm:p-6"
    >
      <h2
        lang="de"
        className="font-heading text-2xl font-semibold wrap-anywhere text-strong-foreground"
      >
        {lemma}
      </h2>
      {sentence !== null && (
        <p lang="de" className="wrap-anywhere">
          {sentence}
        </p>
      )}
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
