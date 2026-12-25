import { useId, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  cardTypeOrder,
  cardTypes as cardTypeDetails,
  checkCards,
  type CardEntry,
  type CardType,
} from "./card-import"

/** Cards the learner chose to import, checked and of one card type. */
export type CardImport = { type: CardType; cards: CardEntry[] }

export function ImportCardsDialog({
  open,
  onOpenChange,
  cardTypes,
  onImport,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The source's card types in their remembered order, the first chosen at first. */
  cardTypes: CardType[]
  onImport: (cardImport: CardImport) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import cards from JSON</DialogTitle>
          <DialogDescription>
            Paste a JSON array matching the selected card type. Each card needs
            a unique id. Simple cards require frontText and backText; speech and
            grammar cards require sentence; vocabulary cards require word. Other
            shown fields are optional. Imported cards are created as drafts.
          </DialogDescription>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts with an empty text. */}
        <ImportCardsForm
          cardTypes={cardTypes}
          onImport={(cardImport) => {
            onOpenChange(false)
            onImport(cardImport)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function ImportCardsForm({
  cardTypes,
  onImport,
}: {
  cardTypes: CardType[]
  onImport: (cardImport: CardImport) => void
}) {
  const id = useId()
  const [type, setType] = useState(cardTypes[0])
  const [text, setText] = useState("")
  // A new card type checks the text already entered against its own fields.
  const check = useMemo(() => checkCards(text, type), [text, type])
  const typeItems = cardTypeOrder
    .filter((value) => cardTypes.includes(value))
    .map((value) => ({ value, label: cardTypeDetails[value].label }))

  function startImport(event: React.FormEvent) {
    event.preventDefault()
    if (check.kind === "valid") {
      onImport({ type, cards: check.cards })
    }
  }

  return (
    <form onSubmit={startImport} className="flex min-h-0 flex-col gap-6">
      <FieldGroup className="-mx-1 min-h-0 overflow-y-auto px-1">
        <Field>
          <FieldLabel htmlFor={`${id}-type`}>Card type</FieldLabel>
          <Select
            items={typeItems}
            value={type}
            onValueChange={(value) => value && setType(value)}
          >
            <SelectTrigger id={`${id}-type`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {typeItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldTitle id={`${id}-structure`}>
            Expected JSON structure
          </FieldTitle>
          <figure
            aria-labelledby={`${id}-structure`}
            className="min-w-0 overflow-x-auto rounded-xl bg-muted p-3"
          >
            <pre className="font-mono text-xs">
              <code>
                {JSON.stringify(cardTypeDetails[type].example, null, 2)}
              </code>
            </pre>
          </figure>
        </Field>
        <Field data-invalid={check.kind === "invalid" || undefined}>
          <FieldLabel htmlFor={`${id}-json`}>Cards JSON</FieldLabel>
          <Textarea
            id={`${id}-json`}
            value={text}
            spellCheck={false}
            aria-invalid={check.kind === "invalid" || undefined}
            aria-describedby={
              check.kind === "invalid" ? `${id}-problems` : undefined
            }
            className="max-h-64 min-h-32 font-mono text-xs md:text-xs"
            onChange={(event) => setText(event.target.value)}
          />
          {check.kind === "invalid" && (
            <FieldError
              id={`${id}-problems`}
              className="break-words whitespace-pre-line"
            >
              {check.problems.join("\n")}
            </FieldError>
          )}
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={check.kind !== "valid"}>
          {importLabel(check.kind === "valid" ? check.cards.length : 0)}
        </Button>
      </DialogFooter>
    </form>
  )
}

function importLabel(count: number): string {
  if (count === 0) {
    return "Import"
  }
  return count === 1 ? "Import 1 card" : `Import ${count} cards`
}
