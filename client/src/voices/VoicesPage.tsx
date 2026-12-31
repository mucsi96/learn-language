import { Add01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useAudioOutput } from "@/lib/sound"
import { pageTitle } from "@/lib/title"
import { useLimits } from "@/usage-limits/api"
import { RateLimits } from "@/usage-limits/RateLimits"
import { AddVoiceDialog } from "./AddVoiceDialog"
import {
  languages,
  useAddVoice,
  useDeleteVoice,
  usePreviewCards,
  useVoices,
  type PreviewCard,
  type Voice,
} from "./api"
import { FrontAudioSwitch } from "./FrontAudioSwitch"
import { useMadeSpeech } from "./useMadeSpeech"
import { useVoicePreview } from "./useVoicePreview"
import { VoicePreview } from "./VoicePreview"
import { VoiceTable, type VoicePreviewer } from "./VoiceTable"

/** The settings page with the voices that read cards aloud. */
export function VoicesPage() {
  const { voices, isPending } = useVoices()
  const previewCards = usePreviewCards()
  const [previewIndex, setPreviewIndex] = useState(0)
  const { make } = useMadeSpeech()
  const { preview, start, stop } = useVoicePreview(useAudioOutput())
  const previewer: VoicePreviewer = {
    preview,
    start: (voiceId, texts) =>
      void start(voiceId, () =>
        make(
          voiceId,
          texts.map((text) => ({ text }))
        )
      ),
    stop,
  }
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<Voice | null>(null)
  // Held here, not in the dialogs, which close before their requests finish.
  const addVoice = useAddVoice()
  const deleteVoice = useDeleteVoice()

  function removeVoice({ id }: Voice) {
    // Its button to stop the preview goes with it.
    if (preview?.voiceId === id) stop()
    deleteVoice.mutate(id)
  }

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Voice Settings")}</title>
      <header className="flex items-center gap-2">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Voice
        </h1>
        {/* Only once there is a list for the new voice to appear in. */}
        <AddButton disabled={!voices} onClick={() => setAdding(true)} />
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <FrontAudioSwitch />
          <AudioLimits />
          <VoiceGroups
            voices={voices}
            isPending={isPending}
            card={previewCards.cards?.[previewIndex]}
            previewer={previewer}
            onAdd={() => setAdding(true)}
            onDelete={setDeleting}
          />
        </div>
        <VoicePreview
          cards={previewCards.cards}
          isLoading={previewCards.isLoading}
          index={previewIndex}
          onMove={setPreviewIndex}
          onLoadAgain={() => {
            setPreviewIndex(0)
            previewCards.loadAgain()
          }}
        />
      </div>
      <AddVoiceDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdd={(voice) => addVoice.mutate(voice)}
      />
      <ConfirmationDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && removeVoice(deleting)}
      >
        Delete voice "{deleting?.name}" for{" "}
        {languages.find(({ value }) => value === deleting?.language)?.label}?
      </ConfirmationDialog>
    </section>
  )
}

/** The limits on texts read aloud. Nothing is shown until they are known, so nothing looks unlimited that is not. */
function AudioLimits() {
  const { limits } = useLimits("audio")
  return limits && <RateLimits kind="audio" limits={limits} />
}

function AddButton({
  disabled,
  onClick,
}: {
  disabled: boolean
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Add voice"
            disabled={disabled}
            onClick={onClick}
          >
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} aria-hidden />
          </Button>
        }
      />
      <TooltipContent>Add voice</TooltipContent>
    </Tooltip>
  )
}

/** The learner's voices, in a table per language that has any. */
function VoiceGroups({
  voices,
  isPending,
  card,
  previewer,
  onAdd,
  onDelete,
}: {
  /** `undefined` until they are loaded and when loading failed. */
  voices: Voice[] | undefined
  isPending: boolean
  /** The card shown in the preview, if any. */
  card: PreviewCard | undefined
  previewer: VoicePreviewer
  onAdd: () => void
  onDelete: (voice: Voice) => void
}) {
  if (isPending) {
    return (
      <ul
        aria-label="Loading voices"
        aria-busy="true"
        className="flex flex-col gap-2"
      >
        {[0, 1, 2].map((row) => (
          <li key={row} className="h-10 animate-pulse rounded-lg bg-muted" />
        ))}
      </ul>
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!voices) return null
  if (!voices.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No voice configurations yet</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onAdd}>Add Voice</Button>
        </EmptyContent>
      </Empty>
    )
  }
  return languages
    .map(({ value, label }) => ({
      name: label,
      voices: voices.filter(({ language }) => language === value),
    }))
    .filter((group) => group.voices.length > 0)
    .map((group) => (
      <VoiceTable
        key={group.name}
        language={group.name}
        voices={group.voices}
        card={card}
        previewer={previewer}
        onDelete={onDelete}
      />
    ))
}
