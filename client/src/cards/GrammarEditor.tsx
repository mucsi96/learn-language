import { useState } from "react"
import { gapPreview } from "@/study/gaps"
import type { EditableGrammarCard } from "./api"
import { CardHeader } from "./CardHeader"
import { Section, TextField } from "./fields"

/**
 * A grammar card's heading row, its German sentence with the gaps in square
 * brackets, its Hungarian translation and German hint, and a preview of the
 * sentence as the learner will practise it, following the German sentence as
 * typed. The changes stay on this page; `kind` is the heading.
 */
export function GrammarEditor({
  card,
  kind,
}: {
  card: EditableGrammarCard
  kind: string
}) {
  const [draft, setDraft] = useState(card)
  const { de, translation } = draft.sentence
  const changeSentence = (sentence: Partial<EditableGrammarCard["sentence"]>) =>
    setDraft({ ...draft, sentence: { ...draft.sentence, ...sentence } })

  return (
    <>
      <CardHeader sourceId={card.sourceId} cardId={card.id} kind={kind} />
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <TextField
            multiline
            label="German Sentence"
            name="German sentence"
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
            onChange={(hint) => setDraft({ ...draft, hint })}
          />
        </div>
        <Section title="Preview (with gaps)">
          <p lang="de" className="break-words">
            {gapPreview(de)}
          </p>
        </Section>
      </div>
    </>
  )
}
