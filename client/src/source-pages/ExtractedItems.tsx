import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cardIdOf, germanOf, type NewFound } from "./found-words"

/**
 * The new words found in flowing text, each as a chip whose menu can leave it
 * out. `onRemove` gets the identifier of the card that the word would have.
 * Nothing is shown without `items`.
 */
export function ExtractedItems({
  items,
  onRemove,
}: {
  items: NewFound[]
  onRemove: (cardId: string) => void
}) {
  const headingId = useId()
  if (items.length === 0) return null
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="text-sm font-medium text-muted-foreground">
        Extracted items
      </h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((found) => {
          const cardId = cardIdOf(found)
          return (
            <li key={cardId}>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="outline" size="sm" lang="de" />}
                >
                  {germanOf(found)}
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top">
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
