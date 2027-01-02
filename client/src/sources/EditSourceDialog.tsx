import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { cardTypeOrder } from "@/cards/card-import"
import { useLearningPartners } from "@/learning-partners/api"
import { useSourceGroups } from "@/source-groups/api"
import {
  useSource,
  type SourceChanges,
  type SourceDetails,
  type SourceType,
} from "./api"
import {
  defaultLimit,
  languageLevels,
  SourceForm,
  type SourceFormValues,
} from "./SourceForm"

/**
 * Changes the settings of the source `sourceId` (none: closed). "Update"
 * hands the changes to `onUpdate` and closes at once, whether or not saving
 * then succeeds; a failure is reported by the app's notification.
 */
export function EditSourceDialog({
  sourceId,
  onClose,
  onUpdate,
}: {
  sourceId: string | null
  onClose: () => void
  onUpdate: (id: string, changes: SourceChanges) => void
}) {
  return (
    <Dialog
      open={sourceId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Source</DialogTitle>
        </DialogHeader>
        {sourceId !== null && (
          <EditSourceForm
            sourceId={sourceId}
            onUpdate={(changes) => {
              onUpdate(sourceId, changes)
              onClose()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditSourceForm({
  sourceId,
  onUpdate,
}: {
  sourceId: string
  onUpdate: (changes: SourceChanges) => void
}) {
  // Fill the form only from settings read since the dialog opened: the
  // cached ones may predate the last update, and saving them would undo it.
  const { data: source, status, isFetchedAfterMount } = useSource(sourceId)
  // These name the chosen partner and group; without them their ids would show.
  const partners = useLearningPartners()
  const groups = useSourceGroups()
  if (
    status === "error" ||
    partners.status === "error" ||
    groups.status === "error"
  ) {
    return <p>The source could not be loaded.</p>
  }
  if (
    !isFetchedAfterMount ||
    source === undefined ||
    partners.status === "pending" ||
    groups.status === "pending"
  ) {
    return (
      <Spinner aria-label="Loading source" className="size-6 self-center" />
    )
  }
  if (source === null) {
    return <p role="alert">This source no longer exists.</p>
  }
  return (
    <SourceForm
      initial={formValues(source)}
      submitLabel="Update"
      onSubmit={onUpdate}
    />
  )
}

/** A stored type can be missing or unknown, which is treated as JSON. */
function knownSourceType(stored: SourceDetails["sourceType"]): SourceType {
  return stored === "PDF" ||
    stored === "IMAGES" ||
    stored === "EBOOK_DICTIONARY" ||
    stored === "WORD_TRIAGE" ||
    stored === "AUDIO_COLLECTION"
    ? stored
    : "JSON"
}

function formValues(source: SourceDetails): SourceFormValues {
  return {
    name: source.name,
    cardTypes: cardTypeOrder.filter((type) => source.cardTypes.includes(type)),
    // Without a level that can be saved, the learner has to choose one.
    languageLevel:
      languageLevels.find(({ value }) => value === source.languageLevel)
        ?.value ?? null,
    sourceType: knownSourceType(source.sourceType),
    collectionFolder: source.collectionPath ?? "",
    formatType: source.formatType,
    startPage: String(source.openingPage ?? 1),
    cardLimit: String(source.cardLimit ?? defaultLimit),
    newCardLimit: String(source.newCardLimit ?? defaultLimit),
    newCardIntroduction: source.newCardIntroduction,
    aiLanguage: source.aiLanguage,
    typingPractice: source.typingPractice,
    learningPartnerId: source.learningPartnerId,
    groupId: source.groupId,
  }
}
