import { Markdown } from "@/components/markdown"
import { Separator } from "@/components/ui/separator"
import type { EditableSimpleCard } from "./api"
import { Section, TextField, type SectionLevel } from "./fields"

/**
 * The fields of a simple card being edited, showing `draft`: its category,
 * topic, front and back, and below them a preview of the front and back
 * formatted as the flashcard formats them, following the fields as typed.
 * `onChange` gets how each change turns the latest draft into the next one.
 * `sectionLevel` is the level of the heading of its section.
 */
export function SimpleFields({
  draft,
  onChange,
  sectionLevel,
}: {
  draft: EditableSimpleCard
  onChange: (change: (draft: EditableSimpleCard) => EditableSimpleCard) => void
  sectionLevel: SectionLevel
}) {
  const change = (texts: Partial<EditableSimpleCard>) =>
    onChange((draft) => ({ ...draft, ...texts }))

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <TextField
          label="Category"
          name="Category"
          value={draft.category ?? ""}
          onChange={(category) => change({ category })}
        />
        <TextField
          label="Topic"
          name="Topic"
          value={draft.topic ?? ""}
          onChange={(topic) => change({ topic })}
        />
        <TextField
          multiline
          label="Front (Markdown)"
          name="Front text"
          value={draft.frontText}
          onChange={(frontText) => change({ frontText })}
        />
        <TextField
          multiline
          label="Back (Markdown)"
          name="Back text"
          value={draft.backText}
          onChange={(backText) => change({ backText })}
        />
      </div>
      <Section title="Preview" level={sectionLevel}>
        <div className="flex min-w-0 flex-col gap-4 overflow-x-auto rounded-lg border p-4">
          <section aria-label="Front preview">
            <Markdown>{draft.frontText}</Markdown>
          </section>
          <Separator />
          <section aria-label="Back preview">
            <Markdown>{draft.backText}</Markdown>
          </section>
        </div>
      </Section>
    </div>
  )
}
