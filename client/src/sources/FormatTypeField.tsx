import { useId } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { FormatType } from "./api"

const formatTypes: { value: FormatType; label: string }[] = [
  { value: "WORD_LIST_WITH_EXAMPLES", label: "Word list with examples" },
  {
    value: "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
    label: "Word list with forms and examples",
  },
  { value: "FLOWING_TEXT", label: "Flowing text" },
]

/** The choice of how the words are laid out on a source's pages; `null` while unset. */
export function FormatTypeField({
  value,
  onValueChange,
}: {
  value: FormatType | null
  onValueChange: (value: FormatType | null) => void
}) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>Format Type</FieldLabel>
      <Select items={formatTypes} value={value} onValueChange={onValueChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Select a format type" />
        </SelectTrigger>
        <SelectContent>
          {formatTypes.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
