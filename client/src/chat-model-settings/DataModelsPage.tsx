import {
  ChatGptIcon,
  ClaudeIcon,
  GoogleIcon,
  GrokIcon,
  StarIcon,
  TickDouble02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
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
 * a control reached by keyboard scrolls out from under the names. A scroll margin
 * on the controls would not do: it counts as part of a control, so the browser
 * takes a covered control for a visible one.
 */
const besideModelColumn = "*:data-[slot=table-container]:scroll-pl-56"

/**
 * The settings page that chooses which chat models may be used for each AI task,
 * and which one is primary.
 */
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

/** A row per model and a column per task, with a switch and a primary choice where they meet. */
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
              // Named after the task alone, without the button it holds.
              <TableHead
                key={value}
                aria-label={label}
                className="pt-3 pb-1 align-bottom whitespace-normal"
              >
                {label}
                <EnableAllButton
                  taskLabel={label}
                  onClick={() =>
                    saveChoice.mutate({
                      task: value,
                      models: models.map(({ name }) => name),
                      enabled: true,
                    })
                  }
                />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {models.map(({ name, provider, enabledTasks, primaryTasks }) => (
            <TableRow key={name} className={matrixRow}>
              <TableHead scope="row" className={modelColumn}>
                <span className="flex items-center gap-2">
                  <ProviderLogo provider={provider} />
                  <span>{name}</span>
                </span>
              </TableHead>
              {tasks.map(({ value: task, label }) => (
                <TableCell key={task}>
                  {/* The gap is as wide as the switch's click area reaches beyond it. */}
                  <div className="flex items-center gap-3">
                    <Switch
                      aria-label={`${name} for ${label}`}
                      checked={enabledTasks.includes(task)}
                      onCheckedChange={(enabled) =>
                        saveChoice.mutate({ task, models: [name], enabled })
                      }
                    />
                    <PrimaryChoice
                      label={`Set ${name} as primary for ${label}`}
                      task={task}
                      checked={primaryTasks.includes(task)}
                      disabled={!enabledTasks.includes(task)}
                      onChoose={() => saveChoice.mutate({ task, model: name })}
                    />
                  </div>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

/**
 * Its icon lines up with the switches below it. The hint opens below as well,
 * to leave the task's name readable, and closes on the way to the switch it covers.
 */
function EnableAllButton({
  taskLabel,
  onClick,
}: {
  taskLabel: string
  onClick: () => void
}) {
  return (
    <Tooltip disableHoverablePopup>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Enable all models for ${taskLabel}`}
            className="-ml-2.5 flex"
            onClick={onClick}
          >
            <HugeiconsIcon icon={TickDouble02Icon} strokeWidth={2} />
          </Button>
        }
      />
      <TooltipContent side="bottom">Enable all models</TooltipContent>
    </Tooltip>
  )
}

/**
 * A radio button that looks like a star, filled when chosen. It is a native one,
 * because the browser groups those by name, here down the column of `task`.
 */
function PrimaryChoice({
  label,
  task,
  checked,
  disabled,
  onChoose,
}: {
  label: string
  task: ChatTask
  checked: boolean
  disabled: boolean
  onChoose: () => void
}) {
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center">
      <input
        type="radio"
        name={`primary-${task}`}
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChoose}
        className="peer absolute inset-0 size-full appearance-none rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed"
      />
      <HugeiconsIcon
        icon={StarIcon}
        strokeWidth={2}
        aria-hidden="true"
        className="pointer-events-none size-5 text-muted-foreground peer-checked:fill-current peer-checked:text-primary peer-disabled:opacity-50"
      />
    </span>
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
