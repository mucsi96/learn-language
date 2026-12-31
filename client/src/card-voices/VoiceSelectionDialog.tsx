import {
  CheckmarkCircle02Icon,
  CircleIcon,
  PlayIcon,
  StopIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { languages } from "@/voices/api"
import { useVoicePreview } from "@/voices/useVoicePreview"
import {
  type CardVoice,
  type LanguageVoices,
  useCardVoices,
  type VoiceChoice,
} from "./api"
import { useCardSpeech } from "./useCardSpeech"
import { useVoiceSelection } from "./useVoiceSelection"

/** What a voice is doing, or what a click on it leads to. */
type VoiceState = "playing" | "making" | "ready" | "incomplete"

const stateTexts: Record<VoiceState, string> = {
  playing: "Playing",
  making: "Making audio…",
  ready: "Click to play",
  incomplete: "Click to preview",
}

/**
 * The voices that can read a card, by language, each to be heard reading it
 * through the page's `audioOutput` and to be chosen to read it from now on. It
 * is rendered only while it is open, so every opening asks for the voices
 * afresh, and closing silences the voice and forgets the audio made and the
 * choice. `onHear` is called when a voice is about to be heard, and `onSave`
 * instead of `onClose` with the choice to save.
 */
export function VoiceSelectionDialog({
  sourceId,
  cardId,
  audioOutput,
  onHear,
  onSave,
  onClose,
}: {
  sourceId: string
  cardId: string
  audioOutput: () => AudioContext
  onHear: () => void
  onSave: (choice: VoiceChoice) => void
  onClose: () => void
}) {
  const { data, isPending, isError } = useCardVoices(sourceId, cardId)
  const speech = useCardSpeech()
  const { isSelected, isWaiting, choose, choiceOf } = useVoiceSelection(speech)
  const { preview, start, stop } = useVoicePreview(audioOutput)

  function stateOf(voice: CardVoice, { texts }: LanguageVoices): VoiceState {
    if (preview?.voiceId === voice.id && preview.phase === "playing")
      return "playing"
    if (speech.isMaking(voice)) return "making"
    return speech.isReady(voice, texts) ? "ready" : "incomplete"
  }

  function hearOrSilence(voice: CardVoice, { texts }: LanguageVoices) {
    if (preview?.voiceId !== voice.id) {
      onHear()
      void start(voice.id, () => speech.load(voice, texts))
    } else if (preview.phase === "playing") {
      stop()
    }
    // Else it is heard as soon as its audio is there.
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100svh-2rem)] flex-col"
      >
        <DialogHeader>
          <DialogTitle>Voice Selection</DialogTitle>
        </DialogHeader>
        {isPending && <LoadingVoices />}
        {isError && (
          <p role="alert" className="text-destructive-soft">
            Failed to load voice configurations. Please try again.
          </p>
        )}
        {data && data.length > 0 && (
          // Padded, so that the ring around the focused voice is not cut off.
          <div className="-m-1 flex min-h-0 flex-col gap-6 overflow-y-auto p-1">
            {data.map((group) => (
              <VoiceList
                key={group.language}
                group={group}
                stateOf={(voice) => stateOf(voice, group)}
                isSelected={(voice) => isSelected(voice, group.language)}
                onClick={(voice) => hearOrSilence(voice, group)}
                onChoose={(voice) => void choose(voice, group)}
              />
            ))}
          </div>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          <Button
            disabled={!data || isWaiting}
            onClick={() => data && onSave(choiceOf(data))}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The voices of one language under its name. */
function VoiceList({
  group: { language, voices },
  stateOf,
  isSelected,
  onClick,
  onChoose,
}: {
  group: LanguageVoices
  stateOf: (voice: CardVoice) => VoiceState
  isSelected: (voice: CardVoice) => boolean
  onClick: (voice: CardVoice) => void
  onChoose: (voice: CardVoice) => void
}) {
  const headingId = useId()
  return (
    <section className="flex flex-col gap-2">
      <h3 id={headingId} className="font-medium text-strong-foreground">
        {languages.find(({ value }) => value === language)?.label}
      </h3>
      <ul aria-labelledby={headingId} className="flex flex-col gap-2">
        {voices.map((voice) => (
          <li key={voice.id} className="flex items-center gap-2">
            <VoiceButton
              voice={voice}
              state={stateOf(voice)}
              onClick={() => onClick(voice)}
            />
            <ChoiceButton
              name={voice.name}
              isSelected={isSelected(voice)}
              onClick={() => onChoose(voice)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Has the voice read the card, and silences it while it does. */
function VoiceButton({
  voice: { name, model },
  state,
  onClick,
}: {
  voice: CardVoice
  state: VoiceState
  onClick: () => void
}) {
  const modelId = useId()
  const stateId = useId()
  return (
    <Button
      variant="outline"
      aria-label={`Voice: ${name}`}
      aria-describedby={`${modelId} ${stateId}`}
      className="h-auto min-w-0 flex-1 justify-start gap-3 px-3 py-2 text-left wrap-anywhere whitespace-normal"
      onClick={onClick}
    >
      {state === "making" ? (
        <Spinner aria-hidden />
      ) : (
        <HugeiconsIcon
          icon={state === "playing" ? StopIcon : PlayIcon}
          strokeWidth={2}
          aria-hidden
        />
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span>{name}</span>
        <span id={modelId} className="text-xs text-muted-foreground">
          {model}
        </span>
        <span id={stateId} className="text-xs text-muted-foreground">
          {stateTexts[state]}
        </span>
      </span>
    </Button>
  )
}

/** Chooses the voice `name`, and shows whether it is chosen. */
function ChoiceButton({
  name,
  isSelected,
  onClick,
}: {
  name: string
  isSelected: boolean
  onClick: () => void
}) {
  const hint = isSelected ? "Selected" : "Select this voice"
  return (
    <Tooltip
      onOpenChange={(_, { reason, allowPropagation }) => {
        // Escape is meant for the dialog, not only for the hint.
        if (reason === "escape-key") allowPropagation()
      }}
    >
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={hint}
            aria-description={name}
            className={
              isSelected ? "text-link hover:text-link" : "text-muted-foreground"
            }
            onClick={onClick}
          >
            <HugeiconsIcon
              icon={isSelected ? CheckmarkCircle02Icon : CircleIcon}
              strokeWidth={2}
              aria-hidden
              className="size-5"
            />
          </Button>
        }
      />
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  )
}

function LoadingVoices() {
  return (
    <div
      role="status"
      aria-label="Loading voices"
      className="flex flex-col gap-2"
    >
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-14 animate-pulse rounded-lg bg-secondary" />
      ))}
    </div>
  )
}
