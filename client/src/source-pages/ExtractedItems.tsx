import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAddKnownWord } from "@/known-words/api"
import { cardIdOf, germanOf, type NewFound } from "./found-words"

/**
 * The new words and sentences found in flowing text, each as a chip whose menu
 * can leave it out, also for good as a known word. `onRemove` gets the identifier
 * of the card it would have, for a known word once that is saved.
 * Nothing is shown without `items`. Many of them scroll below the heading, so
 * that they leave most of the screen to the page.
 */
export function ExtractedItems({
  items,
  onRemove,
}: {
  items: NewFound[]
  onRemove: (cardId: string) => void
}) {
  const headingId = useId()
  const { mutateAsync: addKnownWord } = useAddKnownWord()
  if (items.length === 0) return null
  return (
    <section
      aria-labelledby={headingId}
      className="flex max-h-[33dvh] flex-col gap-2 rounded-lg bg-card p-3 shadow-overlay"
    >
      <h2 id={headingId} className="text-sm font-medium text-muted-foreground">
        Extracted items
      </h2>
      {/* The padding keeps the focus ring of the outer chips from being cut off. */}
      <ul className="-m-1 flex min-h-0 flex-wrap gap-2 overflow-y-auto overscroll-contain p-1">
        {items.map((found) => {
          const cardId = cardIdOf(found)
          const german = germanOf(found)
          return (
            <li key={cardId} className="max-w-full">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      size="sm"
                      lang="de"
                      // A sentence may need several lines.
                      className="h-auto min-h-8 max-w-full py-1 text-left break-words whitespace-normal"
                    />
                  }
                >
                  {german}
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top">
                  <DropdownMenuItem
                    onClick={() => {
                      // The promise, as the callbacks of `mutate` are skipped once the page viewer has been left.
                      addKnownWord(german).then(
                        () => onRemove(cardId),
                        // The app has shown the reason, and the chip stays for another try.
                        () => {}
                      )
                    }}
                  >
                    Add to known words
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onRemove(cardId)}>
                    Ignore once
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
