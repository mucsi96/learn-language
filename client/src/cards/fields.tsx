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

/** The level of a section's heading: one below the heading it belongs to. */
export type SectionLevel = 2 | 3

/** A part of the page headed by `title`, and named by it. */
export function Section({
  title,
  level = 2,
  children,
}: {
  title: string
  level?: SectionLevel
  children: React.ReactNode
}) {
  const headingId = useId()
  const Heading = `h${level}` as const
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <Heading
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {title}
      </Heading>
      {children}
    </section>
  )
}
