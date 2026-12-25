import { ExamplePictures } from "@/components/example-pictures"
import type { EditableSentenceCard } from "./api"
import { CardHeader } from "./CardHeader"
import { TextField } from "./fields"

/**
 * A sentence card's heading row, its German sentence with the Hungarian and
 * English translations, and below them every picture the sentence has, named
 * by the German sentence. `kind` is the heading.
 */
export function SentenceEditor({
  card,
  kind,
}: {
  card: EditableSentenceCard
  kind: string
}) {
  const { de, translation, pictureIds } = card.sentence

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
          />
          <TextField
            multiline
            label="Hungarian Translation"
            name="Hungarian translation"
            value={translation.hu ?? ""}
          />
          <TextField
            multiline
            label="English Translation"
            name="English translation"
            value={translation.en ?? ""}
          />
        </div>
        <div className="max-w-md">
          <ExamplePictures pictureIds={pictureIds} name={de} />
        </div>
      </div>
    </>
  )
}
