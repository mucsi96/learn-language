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
import { useAddGrammarTopic, useGrammarTopics } from "./api"

/** The settings page that lists the learner's grammar topics and adds new ones. */
export function GrammarTopicsPage() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Grammar Topics")}</title>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
          Grammar Topics
        </h1>
        <p className="text-muted-foreground">
          Maintain the list of grammar topics. When creating grammar cards in
          bulk, you pick one of these topics so cards can later be grouped or
          filtered by topic.
        </p>
      </header>
      <AddTopicForm />
      <TopicList />
    </section>
  )
}

/** The "Topic name" field; "Add" or Enter adds the name without surrounding whitespace. */
function AddTopicForm() {
  const id = useId()
  const [name, setName] = useState("")
  const addTopic = useAddGrammarTopic()
  const trimmed = name.trim()
  const canAdd = trimmed !== "" && !addTopic.isPending

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canAdd) {
      return
    }
    // A failure keeps the name, so the learner can correct it or try again.
    addTopic.mutate(trimmed, { onSuccess: () => setName("") })
  }

  // The field is read-only while adding, whose success empties it.
  return (
    <form onSubmit={add} className="flex flex-col gap-2">
      <Label htmlFor={id}>Topic name</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={name}
          placeholder="Enter topic name"
          maxLength={255}
          autoComplete="off"
          readOnly={addTopic.isPending}
          onChange={(event) => setName(event.target.value)}
          className="sm:max-w-sm"
        />
        <Button type="submit" aria-label="Add topic" disabled={!canAdd}>
          Add
        </Button>
      </div>
    </form>
  )
}

function TopicList() {
  const { data: topics, isPending } = useGrammarTopics()

  if (isPending) {
    return (
      <ul
        aria-label="Loading grammar topics"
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
  if (!topics) {
    return null
  }
  if (!topics.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No grammar topics yet</EmptyTitle>
          <EmptyDescription>
            Add a topic to group your grammar cards
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <ul aria-label="Grammar topics" className="flex flex-col divide-y">
      {topics.map((topic) => (
        <li key={topic.id} className="py-2 break-words">
          {topic.name}
        </li>
      ))}
    </ul>
  )
}
