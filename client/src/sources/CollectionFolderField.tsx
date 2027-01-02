import { useId, useState } from "react"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { isCollectionPath } from "./api"

/**
 * The folder an audio collection's stories are in. Without `onFolderChange` it
 * stays as it is. A folder that is not valid is pointed out once the learner has
 * left the field.
 */
export function CollectionFolderField({
  folder,
  onFolderChange,
}: {
  folder: string
  onFolderChange?: (folder: string) => void
}) {
  const id = useId()
  const [left, setLeft] = useState(false)
  const isFixed = onFolderChange === undefined
  const isRejected = !isFixed && left && !isCollectionPath(folder)
  return (
    <Field data-disabled={isFixed}>
      <FieldLabel htmlFor={id}>Collection folder</FieldLabel>
      {isFixed ? (
        // Wraps a long folder: the rest of a disabled single line can't be scrolled to.
        <Textarea
          id={id}
          value={folder}
          disabled
          rows={1}
          aria-describedby={`${id}-help`}
          className="min-h-9 rounded-lg py-1.5 wrap-anywhere"
        />
      ) : (
        <Input
          id={id}
          value={folder}
          placeholder="my-audio-collection/"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={`${id}-help`}
          aria-invalid={isRejected || undefined}
          onChange={(event) => onFolderChange(event.target.value)}
          onBlur={() => setLeft(true)}
        />
      )}
      {isRejected ? (
        <FieldError id={`${id}-help`} className="text-destructive-soft">
          Use lowercase slug folders ending with /
        </FieldError>
      ) : (
        <FieldDescription id={`${id}-help`}>
          Folder in ibari/learn-language, ending with /
        </FieldDescription>
      )}
    </Field>
  )
}
