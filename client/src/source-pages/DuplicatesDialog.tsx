import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import type { Duplicate } from "./api"

/**
 * Lists new cards with the existing ones they may be duplicates of, for the
 * learner to choose which to skip. It scrolls inside itself and closes only with
 * its buttons. `onContinue` gets the identifiers of the cards to skip.
 */
export function DuplicatesDialog({
  duplicates,
  onContinue,
  onCancel,
}: {
  duplicates: Duplicate[]
  onContinue: (skipped: string[]) => void
  onCancel: () => void
}) {
  const id = useId()
  const [skipped, setSkipped] = useState<string[]>([])

  function setSkip(cardId: string, skips: boolean) {
    setSkipped((skipped) =>
      skips ? [...skipped, cardId] : skipped.filter((other) => other !== cardId)
    )
  }

  return (
    // Nothing reacts to Escape or a click outside, so these leave it open.
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100svh-2rem)] flex-col"
      >
        <DialogHeader>
          <DialogTitle>Potential Duplicates</DialogTitle>
          <DialogDescription>
            AI flagged {duplicates.length} new card(s) as potential duplicates
            of existing cards. Review each match and choose which new cards to
            skip.
          </DialogDescription>
        </DialogHeader>
        {/* Room at the sides, so scrolling does not cut off a checkbox's focus ring. */}
        <ul
          aria-label="New cards"
          className="-mx-1 flex min-h-0 flex-col gap-5 overflow-y-auto p-1 wrap-anywhere"
        >
          {duplicates.map(({ cardId, matches }) => (
            <li key={cardId} className="flex flex-col gap-2">
              <Field orientation="horizontal">
                <Checkbox
                  id={`${id}-${cardId}`}
                  checked={skipped.includes(cardId)}
                  onCheckedChange={(checked) => setSkip(cardId, checked)}
                />
                <FieldLabel htmlFor={`${id}-${cardId}`}>
                  <span>
                    Skip new card{" "}
                    <strong className="font-semibold text-strong-foreground">
                      {cardId}
                    </strong>
                  </span>
                </FieldLabel>
              </Field>
              <ul
                aria-label={`Existing cards like ${cardId}`}
                // Lined up with the text of the checkbox.
                className="flex flex-col gap-2 pl-7"
              >
                {matches.map((match) => (
                  <li key={match.cardId}>
                    <p className="font-medium">{match.cardId}</p>
                    {match.reason && (
                      <p className="text-muted-foreground">{match.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={() => onContinue(skipped)}>
            Continue ({duplicates.length - skipped.length} new, {skipped.length}{" "}
            skipped)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
