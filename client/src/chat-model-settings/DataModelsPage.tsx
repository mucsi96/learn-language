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

/**
 * The column of model names stays in view while the tasks scroll by underneath,
 * so it is opaque, also in a row under the pointer.
 */
const modelColumn =
  "sticky left-0 z-10 w-56 min-w-56 bg-background transition-colors group-hover/row:bg-muted"
const matrixRow = "group/row hover:bg-muted"

/**
 * Leaves the width of the model column out of the area the table scrolls in, so
 * a switch reached by keyboard scrolls out from under the names. A scroll margin
 * on the switches would not do: it counts as part of a switch, so the browser
 * takes a covered switch for a visible one.
 */
const besideModelColumn = "*:data-[slot=table-container]:scroll-pl-56"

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
    <div className={besideModelColumn}>
      <Table aria-label="Chat model settings matrix">
        <TableHeader>
          <TableRow className={matrixRow}>
            <TableHead className={modelColumn}>Model</TableHead>
            {tasks.map(({ value, label }) => (
              <TableHead key={value} className="whitespace-normal">
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {models.map(({ name, provider, enabledTasks }) => (
            <TableRow key={name} className={matrixRow}>
              <TableHead scope="row" className={modelColumn}>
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
    </div>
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
