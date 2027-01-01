import { useId, useState } from "react"
import { AppLink } from "@/components/nav-link"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useGrammarTopics } from "@/grammar-topics/api"

/**
 * Asks for the grammar topic of the cards about to be created, as long as it is
 * shown. `onContinue` gets the name of the chosen topic. A learner without
 * topics is led to the page where they are added instead.
 */
export function GrammarTopicDialog({
  onContinue,
  onCancel,
}: {
  onContinue: (topic: string) => void
  onCancel: () => void
}) {
  const id = useId()
  const { data: topics = [], isPending, isSuccess } = useGrammarTopics()
  // Topics that could not be loaded are not missing: the choice is then unavailable.
  const hasNoTopics = isSuccess && topics.length === 0
  const offersChoice = !isPending && !hasNoTopics
  const [chosenName, setChosenName] = useState("")
  // Looked up, as another tab may have renamed or deleted it since.
  const chosen = topics.find(({ name }) => name === chosenName)

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Choose Grammar Topic</DialogTitle>
          {isPending && (
            <DialogDescription role="status">
              Loading topics...
            </DialogDescription>
          )}
          {hasNoTopics && (
            <DialogDescription>
              <span className="block">No grammar topics defined yet.</span>
              <span className="block">
                Add at least one topic before creating grammar cards.
              </span>
            </DialogDescription>
          )}
          {offersChoice && (
            <DialogDescription>
              Select the grammar topic for the cards you are about to create.
            </DialogDescription>
          )}
        </DialogHeader>
        {offersChoice && (
          <Field>
            <FieldLabel htmlFor={id}>Grammar topic</FieldLabel>
            {/* Native, as it cuts off a long name by itself and is easy to use on a phone. */}
            <NativeSelect
              id={id}
              value={chosen?.name ?? ""}
              disabled={topics.length === 0}
              onChange={(event) => setChosenName(event.target.value)}
            >
              {!chosen && (
                <NativeSelectOption value="" hidden disabled>
                  Choose a topic
                </NativeSelectOption>
              )}
              {topics.map((topic) => (
                <NativeSelectOption key={topic.id} value={topic.name}>
                  {topic.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Cancel
          </DialogClose>
          {hasNoTopics && (
            <AppLink
              href="/settings/grammar-topics"
              className={buttonVariants()}
            >
              Manage Topics
            </AppLink>
          )}
          {offersChoice && (
            <Button
              disabled={!chosen}
              onClick={() => chosen && onContinue(chosen.name)}
            >
              Continue
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
