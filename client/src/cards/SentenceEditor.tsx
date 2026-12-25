import { ExamplePictures } from "@/components/example-pictures"
import type { EditableSentenceCard, SentenceEdit } from "./api"
import { CardHeader } from "./CardHeader"
import { TextField } from "./fields"
import { useCardEditor } from "./useCardEditor"

type Sentence = EditableSentenceCard["sentence"]

/**
 * A sentence card's heading row, its German sentence with the Hungarian and
 * English translations, and below them every picture the sentence has, named
 * by the German sentence as typed. The changes stay here until "Update" saves
 * them; `kind` is the heading.
 */
export function SentenceEditor({
  card,
  kind,
}: {
  card: EditableSentenceCard
  kind: string
}) {
  const { draft, change, headerProps } = useCardEditor(
    card,
    hasGermanSentence,
    sentenceEdit
  )
  const { de, translation, pictureIds } = draft.sentence
  const changeSentence = (sentence: Partial<Sentence>) =>
    change({ ...draft, sentence: { ...draft.sentence, ...sentence } })

  return (
    <>
      <CardHeader {...headerProps} kind={kind} />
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
            onChange={(hu) =>
              changeSentence({ translation: { ...translation, hu } })
            }
          />
          <TextField
            multiline
            label="English Translation"
            name="English translation"
            value={translation.en ?? ""}
            onChange={(en) =>
              changeSentence({ translation: { ...translation, en } })
            }
          />
        </div>
        <div className="max-w-md">
          <ExamplePictures pictureIds={pictureIds} name={de} />
        </div>
      </div>
    </>
  )
}

/** A sentence card cannot lose its German sentence. */
function hasGermanSentence(card: EditableSentenceCard): boolean {
  return card.sentence.de.trim() !== ""
}

function sentenceEdit({ sentence }: EditableSentenceCard): SentenceEdit {
  return { type: "SPEECH", de: sentence.de, translation: sentence.translation }
}
