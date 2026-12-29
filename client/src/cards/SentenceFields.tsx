import type { EditablePicture, EditableSentenceCard } from "./api"
import { Section, TextField, type SectionLevel } from "./fields"
import { PictureEditor } from "./PictureEditor"
import { addPicture, toggleFavourite } from "./pictures"

type Sentence = EditableSentenceCard["sentence"]

/**
 * The fields of a sentence card being edited, showing `draft`: its German
 * sentence with the Hungarian and English translations, and below them the
 * section "Images": every picture the sentence has, named by the German
 * sentence as typed, with its favourite mark, and a button making new ones.
 * `onChange` gets how each change turns the latest draft into the next one.
 * `onPicturesFinished` is called once the new pictures of a click are finished.
 * `sectionLevel` is the level of the heading of its section.
 */
export function SentenceFields({
  draft,
  onChange,
  onPicturesFinished,
  sectionLevel,
}: {
  draft: EditableSentenceCard
  onChange: (
    change: (draft: EditableSentenceCard) => EditableSentenceCard
  ) => void
  onPicturesFinished?: () => void
  sectionLevel: SectionLevel
}) {
  const { de, translation, pictures } = draft.sentence
  const changeSentence = (sentence: Partial<Sentence>) =>
    onChange((draft) => ({
      ...draft,
      sentence: { ...draft.sentence, ...sentence },
    }))
  // From the latest pictures, as new ones arrive while the learner edits.
  const changePictures = (
    update: (pictures: EditablePicture[]) => EditablePicture[]
  ) =>
    onChange((draft) => ({
      ...draft,
      sentence: {
        ...draft.sentence,
        pictures: update(draft.sentence.pictures),
      },
    }))

  return (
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
      <Section title="Images" level={sectionLevel}>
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
            onPicturesFinished={onPicturesFinished}
          />
        </div>
      </Section>
    </div>
  )
}
