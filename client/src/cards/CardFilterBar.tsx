import { useId } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Readiness } from "./api"
import {
  readinessOptions,
  stateOptions,
  type CardFilters,
  type StateFilter,
} from "./card-filters"

/** The filters above the cards table. */
export function CardFilterBar({
  filters,
  onChange,
}: {
  filters: CardFilters
  onChange: (filters: CardFilters) => void
}) {
  return (
    <div
      role="group"
      aria-label="Card filters"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <ReadinessFilterSelect
        value={filters.readiness}
        onChange={(readiness) => onChange({ ...filters, readiness })}
      />
      <StateFilterSelect
        value={filters.state}
        onChange={(state) => onChange({ ...filters, state })}
      />
      <IdFilterInput
        value={filters.id}
        onChange={(id) => onChange({ ...filters, id })}
      />
    </div>
  )
}

/** Any number of readinesses; the list stays open while the learner chooses. */
function ReadinessFilterSelect({
  value,
  onChange,
}: {
  value: Readiness[]
  onChange: (readiness: Readiness[]) => void
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>Readiness</Label>
      <Select
        multiple
        items={readinessOptions}
        value={value}
        onValueChange={onChange}
      >
        {/* "All" is a choice like any other, not a hint to choose something. */}
        <SelectTrigger
          id={id}
          aria-label="Filter by readiness"
          className="w-full data-placeholder:text-foreground"
        >
          <SelectValue className="min-w-0">
            {(chosen: Readiness[]) => (
              <span className="truncate">{chosenText(chosen)}</span>
            )}
          </SelectValue>
        </SelectTrigger>
        {/* Below the field, so the choice so far stays in sight. */}
        <SelectContent alignItemWithTrigger={false}>
          {readinessOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** The chosen readinesses in the order they are offered, whatever order they were chosen in. */
function chosenText(chosen: Readiness[]): string {
  if (chosen.length === 0) return "All"
  return readinessOptions
    .filter((option) => chosen.includes(option.value))
    .map((option) => option.label)
    .join(", ")
}

function StateFilterSelect({
  value,
  onChange,
}: {
  value: StateFilter
  onChange: (state: StateFilter) => void
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>State</Label>
      <Select
        items={stateOptions}
        value={value}
        onValueChange={(state) => {
          if (state) onChange(state)
        }}
      >
        <SelectTrigger id={id} aria-label="Filter by state" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {stateOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

/** Follows the text as the learner types. */
function IdFilterInput({
  value,
  onChange,
}: {
  value: string
  onChange: (text: string) => void
}) {
  const inputId = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={inputId}>ID</Label>
      {/* Identifiers are not words, so the browser neither completes nor corrects them. */}
      <Input
        id={inputId}
        type="text"
        aria-label="Filter by ID"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
