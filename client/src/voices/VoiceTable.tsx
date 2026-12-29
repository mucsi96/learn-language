import { Delete02Icon } from "@hugeicons/core-free-icons"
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
import { useChangeVoice, type Gender, type Voice } from "./api"

const genders: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
]

/** The voices for one language, in the order given, under the language's name. */
export function VoiceTable({
  language,
  voices,
  onDelete,
}: {
  /** The language's name. */
  language: string
  voices: Voice[]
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
              <TableCell>{voice.model}</TableCell>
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
                <DeleteButton onClick={() => onDelete(voice)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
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
            className="flex"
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
