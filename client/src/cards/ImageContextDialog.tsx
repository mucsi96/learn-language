import { ImageAdd02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

/** The longest context the server takes. */
const maxContextLength = 500

/**
 * The button "Add image with context" and the dialog it opens, where the learner
 * describes what new pictures should show. "Generate" closes the dialog and hands
 * the description to `onGenerate`; every other way to close it forgets the text.
 */
export function ImageContextDialog({
  disabled,
  onGenerate,
}: {
  disabled: boolean
  onGenerate: (context: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />} disabled={disabled}>
        <HugeiconsIcon
          icon={ImageAdd02Icon}
          strokeWidth={2}
          data-icon="inline-start"
          aria-hidden
        />
        Add image with context
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        {/* Only while open, so every opening starts with an empty field. */}
        {open && (
          <ContextForm
            onGenerate={(context) => {
              setOpen(false)
              onGenerate(context)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ContextForm({
  onGenerate,
}: {
  onGenerate: (context: string) => void
}) {
  const id = useId()
  const [context, setContext] = useState("")

  function submit(event: React.FormEvent) {
    event.preventDefault()
    onGenerate(context)
  }

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-6">
      <DialogHeader>
        <DialogTitle>Image generation context</DialogTitle>
      </DialogHeader>
      <Field>
        <FieldLabel htmlFor={id}>Additional context</FieldLabel>
        <Textarea
          id={id}
          aria-label="Image generation context"
          value={context}
          maxLength={maxContextLength}
          onChange={(event) => setContext(event.target.value)}
          className="max-h-[40svh] min-h-24"
        />
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={context.trim() === ""}>
          Generate
        </Button>
      </DialogFooter>
    </form>
  )
}
