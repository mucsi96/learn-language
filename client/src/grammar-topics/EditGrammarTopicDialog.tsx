import { useId, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { GrammarTopic } from "./api"

/**
 * Asks for another name for `topic`, open while there is one. Saving closes at
 * once, so whoever opens it keeps the request.
 */
export function EditGrammarTopicDialog({
  topic,
  onClose,
  onSave,
}: {
  topic: GrammarTopic | null
  onClose: () => void
  /** Called with the topic under its new name. */
  onSave: (topic: GrammarTopic) => void
}) {
  return (
    <Dialog open={topic !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false}>
        {/* Only while open, so the form always starts with the topic's name. */}
        {topic && (
          <>
            <DialogHeader>
              <DialogTitle>Edit Grammar Topic</DialogTitle>
            </DialogHeader>
            <EditTopicForm
              presentName={topic.name}
              onSave={(name) => {
                onSave({ ...topic, name })
                onClose()
              }}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** "Save" or Enter hands over the name without surrounding whitespace, if it is a new one. */
function EditTopicForm({
  presentName,
  onSave,
}: {
  presentName: string
  onSave: (name: string) => void
}) {
  const id = useId()
  const [name, setName] = useState(presentName)
  const trimmed = name.trim()
  const canSave = trimmed !== "" && trimmed !== presentName

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (canSave) {
      onSave(trimmed)
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <Field>
        <FieldLabel htmlFor={id}>Topic name</FieldLabel>
        <Input
          id={id}
          value={name}
          maxLength={255}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!canSave}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}
