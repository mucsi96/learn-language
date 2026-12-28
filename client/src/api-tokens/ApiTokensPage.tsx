import { Delete02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useId, useState, type FormEvent } from "react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { pageTitle } from "@/lib/title"
import {
  purposes,
  useApiTokens,
  useDeleteApiToken,
  useGenerateApiToken,
  type ApiToken,
  type Scope,
} from "./api"

/** A token's time of creation in the learner's time zone, as "Mar 5, 2026, 2:30:00 PM". */
const creationTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "medium",
})

/** The settings page that generates, lists and deletes the tokens for tools outside the app. */
export function ApiTokensPage() {
  const [deleting, setDeleting] = useState<ApiToken | null>(null)
  // Held here, not in the dialog, which closes before the request finishes.
  const deleteToken = useDeleteApiToken()

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("API Tokens")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          API Tokens
        </h1>
        <p className="text-muted-foreground">
          Generate API tokens for external tools. Dictionary tokens let e-book
          readers access the translation endpoint. Known cards export tokens
          allow downloading your known words as JSON from the export endpoint.
        </p>
      </header>
      <GenerateTokenForm />
      <TokenList onDelete={setDeleting} />
      <ConfirmationDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteToken.mutate(deleting.id)}
      >
        Delete API token "{deleting?.name}"?
      </ConfirmationDialog>
    </section>
  )
}

/** A token's name and purpose; "Generate" or Enter downloads the new token. */
function GenerateTokenForm() {
  const id = useId()
  const [name, setName] = useState("")
  const [scope, setScope] = useState<Scope | null>(null)
  const generateToken = useGenerateApiToken()
  const trimmed = name.trim()
  const purpose = purposes.find(({ value }) => value === scope)
  const canGenerate =
    trimmed !== "" && purpose !== undefined && !generateToken.isPending

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canGenerate) {
      return
    }
    // A failure keeps both entries, so the learner can try again.
    generateToken.mutate(
      { name: trimmed, purpose },
      {
        onSuccess: () => {
          setName("")
          setScope(null)
        },
      }
    )
  }

  // Both fields are read-only while generating, whose success empties them.
  return (
    <form
      onSubmit={generate}
      className="flex flex-col gap-4 sm:flex-row sm:items-end"
    >
      <div className="flex min-w-0 flex-col gap-2 sm:max-w-sm sm:flex-1">
        <Label htmlFor={`${id}-name`}>Token name</Label>
        <Input
          id={`${id}-name`}
          value={name}
          placeholder="e.g. Kindle, Tolino"
          maxLength={255}
          autoComplete="off"
          readOnly={generateToken.isPending}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Label htmlFor={`${id}-purpose`}>Purpose</Label>
        <Select
          items={purposes}
          value={scope}
          readOnly={generateToken.isPending}
          onValueChange={setScope}
        >
          <SelectTrigger id={`${id}-purpose`} className="w-full sm:w-60">
            <SelectValue placeholder="Choose a purpose" />
          </SelectTrigger>
          <SelectContent>
            {purposes.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" aria-label="Generate token" disabled={!canGenerate}>
        Generate
      </Button>
    </form>
  )
}

/** All tokens; a long list scrolls by itself instead of making the page longer. */
function TokenList({ onDelete }: { onDelete: (token: ApiToken) => void }) {
  const { data: tokens, isPending } = useApiTokens()

  if (isPending) {
    return (
      <ul
        aria-label="Loading API tokens"
        aria-busy="true"
        className="flex flex-col gap-2"
      >
        {[0, 1, 2].map((row) => (
          <li key={row} className="h-14 animate-pulse rounded-lg bg-muted" />
        ))}
      </ul>
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!tokens) {
    return null
  }
  if (!tokens.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No API tokens yet</EmptyTitle>
          <EmptyDescription>
            Generate a token to use with your e-book reader
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <ul
      aria-label="API tokens"
      className="max-h-[50svh] divide-y overflow-y-auto"
    >
      {tokens.map((token) => (
        <li key={token.id} className="flex items-center gap-2 py-2">
          <div className="min-w-0 flex-1">
            <p className="break-words">{token.name}</p>
            <p className="text-sm text-muted-foreground">{details(token)}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete ${token.name}`}
            onClick={() => onDelete(token)}
          >
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} aria-hidden />
          </Button>
        </li>
      ))}
    </ul>
  )
}

/** What a token is for and when it was generated. */
function details({ scope, createdAt }: ApiToken): string {
  const purpose = purposes.find(({ value }) => value === scope)
  return `${purpose?.label} · ${creationTime.format(new Date(createdAt))}`
}
