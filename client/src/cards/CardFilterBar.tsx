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
  lastReviewFilter,
  lastReviewOptions,
  readinessOptions,
  reviewScoreOptions,
  stateOptions,
  type CardFilters,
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
      <FilterSelect
        label="State"
        name="Filter by state"
        options={stateOptions}
        value={filters.state}
        onChange={(state) => onChange({ ...filters, state })}
      />
      <FilterSelect
        label="Last review"
        name="Filter by last review time"
        options={lastReviewOptions}
        value={filters.lastReview.period}
        onChange={(period) =>
          onChange({
            ...filters,
            lastReview: lastReviewFilter(period, new Date()),
          })
        }
      />
      <FilterSelect
        label="Review score"
        name="Filter by review score"
        options={reviewScoreOptions}
        value={filters.reviewScore}
        onChange={(reviewScore) => onChange({ ...filters, reviewScore })}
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

/** A single choice among the options. */
function FilterSelect<Value extends string | number>({
  label,
  name,
  options,
  value,
  onChange,
}: {
  /** The text above the field. */
  label: string
  /** What assistive technology calls the field. */
  name: string
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        items={options}
        value={value}
        onValueChange={(chosen) => {
          if (chosen !== null) onChange(chosen)
        }}
      >
        <SelectTrigger id={id} aria-label={name} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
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
