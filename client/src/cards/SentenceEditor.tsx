import type { EditablePicture, EditableSentenceCard, SentenceEdit } from "./api"
import { CardHeader } from "./CardHeader"
import { Section, TextField } from "./fields"
import { PictureEditor } from "./PictureEditor"
import { addPicture, toggleFavourite } from "./pictures"
import { useCardEditor } from "./useCardEditor"

type Sentence = EditableSentenceCard["sentence"]

/**
 * A sentence card's heading row, its German sentence with the Hungarian and
 * English translations, and below them the section "Images": every picture the
 * sentence has, named by the German sentence as typed, with its favourite mark,
 * and a button making new ones. The changes stay here until "Update", "Remove
 * flag" or finished new pictures save them; `kind` is the heading.
 */
export function SentenceEditor({
  card,
  kind,
}: {
  card: EditableSentenceCard
  kind: string
}) {
  const { draft, change, finishPictures, headerProps } = useCardEditor(
    card,
    hasGermanSentence,
    sentenceEdit
  )
  const { de, translation, pictures } = draft.sentence
  const changeSentence = (sentence: Partial<Sentence>) =>
    change((draft) => ({
      ...draft,
      sentence: { ...draft.sentence, ...sentence },
    }))
  // From the latest pictures, as new ones arrive while the learner edits.
  const changePictures = (
    update: (pictures: EditablePicture[]) => EditablePicture[]
  ) =>
    change((draft) => ({
      ...draft,
      sentence: {
        ...draft.sentence,
        pictures: update(draft.sentence.pictures),
      },
    }))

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
        <Section title="Images">
          <div className="max-w-md">
            <PictureEditor
              pictures={pictures}
              sentence={de}
              addLabel="Add image"
              onToggleFavourite={(id) =>
                changePictures((pictures) => toggleFavourite(pictures, id))
              }
              onPictureReady={(picture, before) =>
                changePictures((pictures) =>
                  addPicture(pictures, picture, before)
                )
              }
              onPicturesFinished={finishPictures}
            />
          </div>
        </Section>
      </div>
    </>
  )
}

/** A sentence card cannot lose its German sentence. */
function hasGermanSentence(card: EditableSentenceCard): boolean {
  return card.sentence.de.trim() !== ""
}

function sentenceEdit({ sentence }: EditableSentenceCard): SentenceEdit {
  return { type: "SPEECH", ...sentence }
}
