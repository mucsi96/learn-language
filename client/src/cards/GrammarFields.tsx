import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { gapPreview, gapWords, withGap, withoutGap } from "@/study/gaps"
import type { EditableGrammarCard } from "./api"
import { Section, TextField, type SectionLevel } from "./fields"

/**
 * The fields of a grammar card being edited, showing `draft`: its German
 * sentence with the gaps in square brackets, its Hungarian translation and
 * German hint, a button making the words selected in the sentence a gap, the
 * list of its gaps (each removable) and a preview of the sentence as the
 * learner will practise it, both following the German sentence as typed.
 * `onChange` gets how each change turns the latest draft into the next one.
 * `sectionLevel` is the level of the headings of its sections.
 */
export function GrammarFields({
  draft,
  onChange,
  sectionLevel,
}: {
  draft: EditableGrammarCard
  onChange: (
    change: (draft: EditableGrammarCard) => EditableGrammarCard
  ) => void
  sectionLevel: SectionLevel
}) {
  const { de, translation } = draft.sentence
  const changeSentence = (sentence: Partial<EditableGrammarCard["sentence"]>) =>
    onChange((draft) => ({
      ...draft,
      sentence: { ...draft.sentence, ...sentence },
    }))
  const germanField = useRef<HTMLTextAreaElement>(null)

  // The field keeps its selection after losing focus to the button.
  function addGapFromSelection() {
    if (!germanField.current) return
    const { selectionStart, selectionEnd } = germanField.current
    const sentence = withGap(de, selectionStart, selectionEnd)
    if (sentence !== de) changeSentence({ de: sentence })
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <TextField
          multiline
          label="German Sentence"
          name="German sentence"
          ref={germanField}
          value={de}
          onChange={(de) => changeSentence({ de })}
        />
        <TextField
          multiline
          label="Hungarian Translation"
          name="Hungarian translation"
          value={translation.hu ?? ""}
          onChange={(hu) => changeSentence({ translation: { hu } })}
        />
        <TextField
          label="Hint (German)"
          name="Hint in German"
          value={draft.hint ?? ""}
          onChange={(hint) => onChange((draft) => ({ ...draft, hint }))}
        />
        <Button
          variant="outline"
          className="self-start"
          onClick={addGapFromSelection}
        >
          Add Gap from Selection
        </Button>
      </div>
      <Section title="Gaps" level={sectionLevel}>
        <GapList
          sentence={de}
          onRemove={(index) => changeSentence({ de: withoutGap(de, index) })}
        />
      </Section>
      <Section title="Preview (with gaps)" level={sectionLevel}>
        <p lang="de" className="break-words">
          {gapPreview(de)}
        </p>
      </Section>
    </div>
  )
}

/** The gaps of `sentence`, in order, or how to create one when it has none. */
function GapList({
  sentence,
  onRemove,
}: {
  sentence: string
  onRemove: (index: number) => void
}) {
  const gaps = gapWords(sentence)
  if (gaps.length === 0) {
    return (
      <p className="text-muted-foreground">
        Select text in the sentence above and click "Add Gap from Selection" to
        create gaps.
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-2">
      {gaps.map((words, index) => (
        <li
          // A gap is known only by its place: the same words may recur.
          key={index}
          aria-label={`Gap: ${words}`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
        >
          <span lang="de" className="min-w-0 break-words">
            {words}
          </span>
          <Button variant="outline" size="sm" onClick={() => onRemove(index)}>
            Remove gap
          </Button>
        </li>
      ))}
    </ul>
  )
}
