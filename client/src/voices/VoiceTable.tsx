import {
  Delete02Icon,
  StopIcon,
  VolumeHighIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  genders,
  useChangeVoice,
  type Gender,
  type Language,
  type PreviewCard,
  type Voice,
} from "./api"
import type { Preview } from "./useVoicePreview"

/** Has a voice read texts aloud, and silences it; `preview` is what is being read. */
export type VoicePreviewer = {
  preview: Preview | null
  start: (voiceId: number, texts: string[]) => void
  stop: () => void
}

/** The voices for one language, in the order given, under the language's name. */
export function VoiceTable({
  language,
  voices,
  card,
  previewer,
  onDelete,
}: {
  /** The language's name. */
  language: string
  voices: Voice[]
  /** The card each voice can be heard reading, if any. */
  card: PreviewCard | undefined
  previewer: VoicePreviewer
  /** Called with the voice whose "Delete voice" was clicked. */
  onDelete: (voice: Voice) => void
}) {
  const headingId = useId()
  const changeVoice = useChangeVoice()
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h2
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {language}
      </h2>
      <Table aria-labelledby={headingId}>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Model</TableHead>
            <TableHead>Voice gender</TableHead>
            <TableHead>Enabled</TableHead>
            <TableHead className="w-0">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {voices.map((voice) => (
            <TableRow key={voice.id}>
              <TableCell className="min-w-40 break-words whitespace-normal">
                {voice.name}
              </TableCell>
              <TableCell>{categoryName(voice.category)}</TableCell>
              <TableCell className="min-w-28 whitespace-normal">
                {voice.model}
              </TableCell>
              <TableCell>
                <GenderChoice
                  gender={voice.gender}
                  onChoose={(gender) =>
                    changeVoice.mutate({ id: voice.id, gender })
                  }
                />
              </TableCell>
              <TableCell>
                <Switch
                  aria-label={
                    voice.isEnabled ? "Disable voice" : "Enable voice"
                  }
                  checked={voice.isEnabled}
                  disabled={voice.gender === null}
                  className="flex"
                  onCheckedChange={(isEnabled) =>
                    changeVoice.mutate({ id: voice.id, isEnabled })
                  }
                />
              </TableCell>
              <TableCell>
                <div className="flex">
                  <PreviewButton
                    voice={voice}
                    card={card}
                    previewer={previewer}
                  />
                  <DeleteButton onClick={() => onDelete(voice)} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

/** Has `voice` read `card`, and silences it while it does. */
function PreviewButton({
  voice,
  card,
  previewer: { preview, start, stop },
}: {
  voice: Voice
  card: PreviewCard | undefined
  previewer: VoicePreviewer
}) {
  const phase = preview?.voiceId === voice.id ? preview.phase : null
  const texts = card ? previewTexts(card, voice.language) : []
  const isPlaying = phase === "playing"
  const name = isPlaying ? "Stop preview" : "Preview voice"
  const obstacle =
    phase === null && card && texts.length === 0
      ? "No preview text for this language"
      : undefined
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={name}
            aria-description={obstacle}
            disabled={!isPlaying && (phase === "making" || texts.length === 0)}
            // So that the hint can be read by keyboard too, and the focus stays.
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={() => {
              if (isPlaying) stop()
              else start(voice.id, texts)
            }}
          >
            {phase === "making" ? (
              <Spinner aria-label="Making audio" />
            ) : (
              <HugeiconsIcon
                icon={isPlaying ? StopIcon : VolumeHighIcon}
                strokeWidth={2}
                aria-hidden
              />
            )}
          </Button>
        }
      />
      <TooltipContent>{obstacle ?? name}</TooltipContent>
    </Tooltip>
  )
}

/** The card's texts in `language`, in the order they are read. */
function previewTexts(card: PreviewCard, language: Language): string[] {
  const texts = {
    de: [card.word, card.germanSentence],
    hu: [card.hungarian, card.hungarianSentence],
  }
  return texts[language].filter((text) => text !== null)
}

function DeleteButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete voice"
            onClick={onClick}
          >
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} aria-hidden />
          </Button>
        }
      />
      <TooltipContent>Delete</TooltipContent>
    </Tooltip>
  )
}

/** The voice's gender, with a hint that it is needed as long as there is none. */
function GenderChoice({
  gender,
  onChoose,
}: {
  gender: Gender | null
  onChoose: (gender: Gender) => void
}) {
  const hintId = useId()
  return (
    <div className="flex flex-col gap-1">
      <Select
        items={genders}
        value={gender}
        onValueChange={(chosen) => {
          if (chosen !== null) onChoose(chosen)
        }}
      >
        <SelectTrigger
          aria-label="Voice gender"
          aria-describedby={gender === null ? hintId : undefined}
          className="w-32"
        >
          <SelectValue placeholder="Not chosen" />
        </SelectTrigger>
        <SelectContent>
          {genders.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {gender === null && (
        <p id={hintId} className="text-xs text-muted-foreground">
          Select before generating audio
        </p>
      )}
    </div>
  )
}

/** ElevenLabs calls the voices it provides itself "premade". */
function categoryName(category: string | null): string | null {
  return category === "premade" ? "default" : category
}
