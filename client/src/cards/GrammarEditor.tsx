import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { gapPreview, gapWords, withGap, withoutGap } from "@/study/gaps"
import type { EditableGrammarCard, GrammarEdit } from "./api"
import { CardHeader } from "./CardHeader"
import { Section, TextField } from "./fields"
import { useCardEditor } from "./useCardEditor"

/**
 * A grammar card's heading row, its German sentence with the gaps in square
 * brackets, its Hungarian translation and German hint, a button making the
 * words selected in the sentence a gap, the list of its gaps (each
 * removable) and a preview of the sentence as the learner will practise
 * it, both following the German sentence as typed. The changes stay here
 * until "Update" saves them; `kind` is the heading.
 */
export function GrammarEditor({
  card,
  kind,
}: {
  card: EditableGrammarCard
  kind: string
}) {
  const { draft, change, headerProps } = useCardEditor(
    card,
    hasGermanSentence,
    grammarEdit
  )
  const { de, translation } = draft.sentence
  const changeSentence = (sentence: Partial<EditableGrammarCard["sentence"]>) =>
    change({ ...draft, sentence: { ...draft.sentence, ...sentence } })
  const germanField = useRef<HTMLTextAreaElement>(null)

  // The field keeps its selection after losing focus to the button.
  function addGapFromSelection() {
    if (!germanField.current) return
    const { selectionStart, selectionEnd } = germanField.current
    const sentence = withGap(de, selectionStart, selectionEnd)
    if (sentence !== de) changeSentence({ de: sentence })
  }

  return (
    <>
      <CardHeader {...headerProps} kind={kind} />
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
            onChange={(hint) => change({ ...draft, hint })}
          />
          <Button
            variant="outline"
            className="self-start"
            onClick={addGapFromSelection}
          >
            Add Gap from Selection
          </Button>
        </div>
        <Section title="Gaps">
          <GapList
            sentence={de}
            onRemove={(index) => changeSentence({ de: withoutGap(de, index) })}
          />
        </Section>
        <Section title="Preview (with gaps)">
          <p lang="de" className="break-words">
            {gapPreview(de)}
          </p>
        </Section>
      </div>
    </>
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

/** A grammar card cannot lose its German sentence. */
function hasGermanSentence(card: EditableGrammarCard): boolean {
  return card.sentence.de.trim() !== ""
}

/** The card as typed; the server trims the hint. */
function grammarEdit({ sentence, hint }: EditableGrammarCard): GrammarEdit {
  return {
    type: "GRAMMAR",
    de: sentence.de,
    translation: sentence.translation,
    hint,
  }
}
