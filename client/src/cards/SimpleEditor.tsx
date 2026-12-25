import { Markdown } from "@/components/markdown"
import { Separator } from "@/components/ui/separator"
import type { EditableSimpleCard, SimpleEdit } from "./api"
import { CardHeader } from "./CardHeader"
import { Section, TextField } from "./fields"
import { useCardEditor } from "./useCardEditor"

/**
 * A simple card's heading row, its category, topic, front and back, and below
 * them a preview of the front and back formatted as the flashcard formats
 * them, following the fields as typed. The changes stay here until "Update"
 * saves them; `kind` is the heading.
 */
export function SimpleEditor({
  card,
  kind,
}: {
  card: EditableSimpleCard
  kind: string
}) {
  const {
    draft,
    change: changeCard,
    headerProps,
  } = useCardEditor(card, hasFrontAndBack, simpleEdit)
  const change = (texts: Partial<EditableSimpleCard>) =>
    changeCard({ ...draft, ...texts })

  return (
    <>
      <CardHeader {...headerProps} kind={kind} />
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
        <Section title="Preview">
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
    </>
  )
}

/** A simple card cannot lose its front or back. */
function hasFrontAndBack({ frontText, backText }: EditableSimpleCard): boolean {
  return frontText.trim() !== "" && backText.trim() !== ""
}

/** The texts as typed; the server trims the topic and category. */
function simpleEdit({
  frontText,
  backText,
  topic,
  category,
}: EditableSimpleCard): SimpleEdit {
  return { type: "SIMPLE", frontText, backText, topic, category }
}
