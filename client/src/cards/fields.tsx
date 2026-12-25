import { useId } from "react"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

/**
 * A labelled text field, named `name` for assistive technology: a single line,
 * or several with `multiline`. Without `onChange` it cannot be changed; `ref`
 * reaches the text box itself, for reading its selection.
 */
export function TextField({
  label,
  name,
  value,
  onChange,
  multiline,
  ref,
}: {
  label: string
  name: string
  value: string
  onChange?: (text: string) => void
} & (
  | { multiline: true; ref?: React.Ref<HTMLTextAreaElement> }
  | { multiline?: false; ref?: React.Ref<HTMLInputElement> }
)) {
  const id = useId()
  const props = {
    id,
    "aria-label": name,
    value,
    readOnly: !onChange,
    className: "w-full min-w-0",
  }
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {multiline ? (
        <Textarea
          {...props}
          ref={ref}
          onChange={(event) => onChange?.(event.target.value)}
        />
      ) : (
        <Input
          {...props}
          ref={ref}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
    </Field>
  )
}

/** A part of the page headed by `title`, and named by it. */
export function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}
