import { useId } from "react"
import { NumberField } from "@/components/number-field"
import { Field, FieldLabel } from "@/components/ui/field"
import { useSaveLimit, type LimitedKind, type Limits } from "./api"

/** Every limit in the order to show them: its visible label, and its longer name, which follows that of the kind. */
const limitFields = [
  {
    limit: "perMinute",
    label: "Requests per minute",
    name: "rate limit per minute",
  },
  {
    limit: "maxConcurrent",
    label: "Max concurrent requests",
    name: "max concurrent requests",
  },
  {
    limit: "daily",
    label: "Daily limit (0 = no limit)",
    name: "daily limit",
  },
] as const

/** What the name of each number field begins with. */
const kindNames: Record<LimitedKind, string> = {
  image: "Image",
  audio: "Audio",
}

/** The number fields of the limits on `kind`, which hold for all its models together. */
export function RateLimits({
  kind,
  limits,
}: {
  kind: LimitedKind
  limits: Limits
}) {
  const saveLimit = useSaveLimit(kind)
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        Rate Limit
      </h2>
      <div className="grid items-end gap-4 sm:grid-cols-3">
        {limitFields.map(({ limit, label, name }) => (
          <Field key={limit}>
            <FieldLabel htmlFor={`${id}-${limit}`}>{label}</FieldLabel>
            <NumberField
              id={`${id}-${limit}`}
              name={`${kindNames[kind]} ${name}`}
              value={limits[limit]}
              onSave={(value) => saveLimit.mutate({ limit, value })}
            />
          </Field>
        ))}
      </div>
    </section>
  )
}
