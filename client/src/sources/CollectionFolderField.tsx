import { useId } from "react"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

/** The folder an audio collection's stories are in, which stays as it is. */
export function CollectionFolderField({ folder }: { folder: string }) {
  const id = useId()
  return (
    <Field data-disabled>
      <FieldLabel htmlFor={id}>Collection folder</FieldLabel>
      {/* Wraps a long folder: the rest of a disabled single line can't be scrolled to. */}
      <Textarea
        id={id}
        value={folder}
        disabled
        rows={1}
        aria-describedby={`${id}-hint`}
        className="min-h-9 rounded-lg py-1.5 wrap-anywhere"
      />
      <FieldDescription id={`${id}-hint`}>
        Folder in ibari/learn-language, ending with /
      </FieldDescription>
    </Field>
  )
}
