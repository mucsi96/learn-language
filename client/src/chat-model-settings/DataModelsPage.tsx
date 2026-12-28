import {
  ChatGptIcon,
  ClaudeIcon,
  GoogleIcon,
  GrokIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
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
import { pageTitle } from "@/lib/title"
import {
  useChatModels,
  useSaveModelChoice,
  type ChatTask,
  type Provider,
} from "./api"

/** The tasks in the order of their columns. */
const tasks: { value: ChatTask; label: string }[] = [
  { value: "TRANSLATION", label: "Translation" },
  { value: "EXTRACTION", label: "Extraction" },
  { value: "CLASSIFICATION", label: "Classification" },
  { value: "DUPLICATE_DETECTION", label: "Duplicate Detection" },
  { value: "IMAGE_DESCRIPTION", label: "Image Description" },
  { value: "EXPLANATION", label: "Explanation" },
  { value: "ANSWER_CHECK", label: "Answer Check" },
  { value: "LESSON_DESCRIPTION", label: "Lesson Description" },
  { value: "CARD_GENERATION", label: "Card Generation" },
]

/** Each provider's name and logo; Anthropic and xAI go by the mark of their chat model. */
const providers: Record<Provider, { name: string; logo: IconSvgElement }> = {
  OPENAI: { name: "OpenAI", logo: ChatGptIcon },
  ANTHROPIC: { name: "Anthropic", logo: ClaudeIcon },
  XAI: { name: "xAI", logo: GrokIcon },
  GOOGLE: { name: "Google", logo: GoogleIcon },
}

/** The settings page that chooses which chat models may be used for each AI task. */
export function DataModelsPage() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Data Model Settings")}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Data Models
      </h1>
      <ModelMatrix />
    </section>
  )
}

/** A row per model and a column per task, with a switch where they meet. */
function ModelMatrix() {
  const { models, isPending } = useChatModels()
  const saveChoice = useSaveModelChoice()

  if (isPending) {
    return (
      <Spinner
        aria-label="Loading chat models"
        className="size-6 self-center"
      />
    )
  }
  // The failure is reported as a notification; unread choices are not disabled ones.
  if (!models) return null

  return (
    <Table aria-label="Chat model settings matrix">
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          {tasks.map(({ value, label }) => (
            <TableHead key={value}>{label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {models.map(({ name, provider, enabledTasks }) => (
          <TableRow key={name}>
            <TableHead scope="row">
              <span className="flex items-center gap-2">
                <ProviderLogo provider={provider} />
                <span>{name}</span>
              </span>
            </TableHead>
            {tasks.map(({ value: task, label }) => (
              <TableCell key={task}>
                <Switch
                  aria-label={`${name} for ${label}`}
                  checked={enabledTasks.includes(task)}
                  onCheckedChange={(enabled) =>
                    saveChoice.mutate({ task, models: [name], enabled })
                  }
                />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function ProviderLogo({ provider }: { provider: Provider }) {
  const { name, logo } = providers[provider]
  return (
    <HugeiconsIcon
      icon={logo}
      strokeWidth={2}
      role="img"
      aria-label={name}
      className="size-5 shrink-0"
    />
  )
}
