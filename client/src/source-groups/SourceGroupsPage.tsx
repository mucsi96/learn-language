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
import { useAddSourceGroup, useSourceGroups } from "./api"

export function SourceGroupsPage() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Source Groups")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Source Groups
        </h1>
        <p className="text-muted-foreground">
          Group sources together to share known words. A word added to any
          source in a group is treated as already known across every source in
          the same group.
        </p>
      </header>
      <AddGroupForm />
      <GroupList />
    </section>
  )
}

/** The "Group name" field; "Add" or Enter adds the name without surrounding whitespace. */
function AddGroupForm() {
  const id = useId()
  const [name, setName] = useState("")
  const addGroup = useAddSourceGroup()
  const trimmed = name.trim()
  const canAdd = trimmed !== "" && !addGroup.isPending

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canAdd) {
      return
    }
    // A failure keeps the name, so the learner can correct it or try again.
    addGroup.mutate(trimmed, { onSuccess: () => setName("") })
  }

  return (
    <form onSubmit={add} className="flex flex-col gap-2">
      <Label htmlFor={id}>Group name</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={name}
          placeholder="Enter group name"
          maxLength={255}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          className="sm:max-w-sm"
        />
        <Button type="submit" aria-label="Add group" disabled={!canAdd}>
          Add
        </Button>
      </div>
    </form>
  )
}

function GroupList() {
  const { data: groups, isPending } = useSourceGroups()

  if (isPending) {
    return (
      <ul
        aria-label="Loading source groups"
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
  if (!groups) {
    return null
  }
  if (!groups.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No source groups yet</EmptyTitle>
          <EmptyDescription>
            Add a group to share known words between sources
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <ul aria-label="Source groups" className="flex flex-col divide-y">
      {groups.map((group) => (
        <li key={group.id} className="py-2.5 break-words">
          {group.name}
        </li>
      ))}
    </ul>
  )
}
