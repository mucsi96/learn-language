import { AppLink } from "@/components/nav-link"
import { buttonVariants } from "@/components/ui/button"
import type { CompletionStep, DraftProgress } from "./draft-completion"
import { ProgressDialog, ProgressMarks, ProviderCalls } from "./progress-dialog"

/** What the learner reads while the models are asked for each step. */
const stepTexts: Record<CompletionStep, string> = {
  WORD_TYPE: "Detecting word type...",
  GENDER: "Detecting gender...",
  TRANSLATIONS: "Translating to multiple languages...",
  HUNGARIAN: "Translating to Hungarian...",
  ENGLISH: "Translating to English...",
  SPEAKERS: "Identifying sentence voices...",
  IMAGES: "Generating images...",
}

/** What is happening to the draft, or what became of it. */
function hint(draft: DraftProgress): string {
  switch (draft.state) {
    case "waiting":
      return `${draft.name}: Queued`
    case "working":
      return `${draft.text}: ${stepTexts[draft.step]}`
    case "completed":
      return `${draft.text}: Done`
    case "failed":
      return `${draft.name}: Error - ${draft.reason}`
  }
}

/**
 * Shows how far the completion of each draft is, and why drafts failed. Once
 * all are finished and the page is not `isBusy` with what follows from them, it
 * can be closed and leads to the review of the completed cards.
 */
export function CompletionDialog({
  progress,
  isBusy = false,
  onClose,
}: {
  progress: DraftProgress[]
  isBusy?: boolean
  onClose: () => void
}) {
  const failed = progress.filter((draft) => draft.state === "failed")
  const working = progress.filter((draft) => draft.state === "working")

  return (
    <ProgressDialog
      title="Creating Cards"
      finished={
        !isBusy &&
        progress.every(
          ({ state }) => state === "completed" || state === "failed"
        )
      }
      onClose={onClose}
      actions={
        <AppLink href="/cards-in-review" className={buttonVariants()}>
          Review cards
        </AppLink>
      }
    >
      <ProgressMarks
        heading="Cards"
        marks={progress.map((draft) => ({
          id: draft.id,
          name: draft.name,
          state: draft.state,
          hint: hint(draft),
        }))}
      />
      <ProviderCalls
        heading="Image API"
        active={working.reduce((sum, draft) => sum + draft.activeImages, 0)}
        waiting={working.reduce((sum, draft) => sum + draft.waitingImages, 0)}
      />
      {/* Always there: only what is added to a known log is announced. */}
      <div role="log">
        {failed.length > 0 && (
          <div className="mt-6 flex flex-col gap-2">
            <h3 className="font-medium text-strong-foreground">
              Some cards could not be created
            </h3>
            <ul className="flex flex-col gap-1 wrap-anywhere text-destructive-soft">
              {failed.map((draft) => (
                <li key={draft.id}>{hint(draft)}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ProgressDialog>
  )
}
