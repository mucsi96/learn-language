import { useId, useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { pageTitle } from "@/lib/title"
import {
  useAddLearningPartner,
  useLearningPartners,
  type LearningPartner,
} from "./api"

export function LearningPartnersPage() {
  const { data: partners, isPending } = useLearningPartners()

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Learning Partners")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Learning Partners
        </h1>
        <p className="text-muted-foreground">
          Add learning partners who study with you. Assign a partner to a source
          to study together - cards will alternate between you and your partner.
        </p>
      </header>
      <AddPartnerForm />
      <PartnerList partners={partners} isPending={isPending} />
    </section>
  )
}

/** The "Partner name" field; "Add" or Enter adds the name without surrounding whitespace. */
function AddPartnerForm() {
  const id = useId()
  const [name, setName] = useState("")
  const addPartner = useAddLearningPartner()
  const trimmed = name.trim()

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmed || addPartner.isPending) {
      return
    }
    // A failure keeps the name, so the learner can try again.
    addPartner.mutate(trimmed, { onSuccess: () => setName("") })
  }

  return (
    <form onSubmit={add} className="flex flex-col gap-2">
      <Label htmlFor={id}>Partner name</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={name}
          maxLength={255}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          className="sm:max-w-sm"
        />
        <Button type="submit" disabled={!trimmed || addPartner.isPending}>
          Add
        </Button>
      </div>
    </form>
  )
}

function PartnerList({
  partners,
  isPending,
}: {
  partners: LearningPartner[] | undefined
  isPending: boolean
}) {
  if (isPending) {
    return (
      <ul
        aria-label="Loading learning partners"
        aria-busy="true"
        className="flex flex-col gap-2"
      >
        {[0, 1, 2].map((row) => (
          <li key={row} className="h-10 animate-pulse rounded-lg bg-muted" />
        ))}
      </ul>
    )
  }
  // The failure is reported as a notification; an unread list is not an empty one.
  if (!partners) {
    return null
  }
  if (!partners.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No learning partners yet</EmptyTitle>
          <EmptyDescription>Add a partner to study together</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <ul aria-label="Learning partners" className="flex flex-col divide-y">
      {partners.map((partner) => (
        <li key={partner.id} className="py-2 break-words">
          {partner.name}
        </li>
      ))}
    </ul>
  )
}
