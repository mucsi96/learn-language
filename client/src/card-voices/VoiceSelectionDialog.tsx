import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { languages } from "@/voices/api"
import { type LanguageVoices, useCardVoices } from "./api"

/**
 * The voices that can read a card, by language. It is rendered only while it is
 * open, so every opening asks for the voices afresh.
 */
export function VoiceSelectionDialog({
  sourceId,
  cardId,
  onClose,
}: {
  sourceId: string
  cardId: string
  onClose: () => void
}) {
  const { data, isPending, isError } = useCardVoices(sourceId, cardId)

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100svh-2rem)] flex-col"
      >
        <DialogHeader>
          <DialogTitle>Voice Selection</DialogTitle>
        </DialogHeader>
        {isPending && <LoadingVoices />}
        {isError && (
          <p role="alert" className="text-destructive-soft">
            Failed to load voice configurations. Please try again.
          </p>
        )}
        {data && data.length > 0 && (
          <div className="flex min-h-0 flex-col gap-6 overflow-y-auto">
            {data.map((group) => (
              <VoiceList key={group.language} group={group} />
            ))}
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The voices of one language under its name. */
function VoiceList({ group: { language, voices } }: { group: LanguageVoices }) {
  const headingId = useId()
  return (
    <section className="flex flex-col gap-2">
      <h3 id={headingId} className="font-medium text-strong-foreground">
        {languages.find(({ value }) => value === language)?.label}
      </h3>
      <ul aria-labelledby={headingId} className="flex flex-col gap-2">
        {voices.map(({ id, name, model }) => (
          <li
            key={id}
            className="flex flex-col gap-0.5 rounded-lg border px-3 py-2 wrap-anywhere"
          >
            <span className="font-medium">{name}</span>
            <span className="text-xs text-muted-foreground">{model}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function LoadingVoices() {
  return (
    <div
      role="status"
      aria-label="Loading voices"
      className="flex flex-col gap-2"
    >
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-14 animate-pulse rounded-lg bg-secondary" />
      ))}
    </div>
  )
}
