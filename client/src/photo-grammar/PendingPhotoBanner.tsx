import { useEffectEvent, useId, useLayoutEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import type { PhotoSentences } from "@/source-pages/useSourceWords"
import { photoUrl, useDiscardPhoto, type PendingPhoto } from "./api"

/** How many cards can be chosen. */
const counts = [5, 10, 15, 20, 30]

/**
 * Shows the `photo` of a grammar lesson that waits at the source, and lets the
 * learner have `sentences` for grammar cards written from it or discard it. While
 * the sentences are blocked, a text says why. Each photo needs a banner of its own
 * (a `key`), as an error is about the photo it was shown for. `onFocusLost` is
 * called when the banner goes away with the focus in it.
 */
export function PendingPhotoBanner({
  sourceId,
  photo,
  sentences: { count, creation, isBlocked, chooseCount, create },
  onFocusLost,
}: {
  sourceId: string
  photo: PendingPhoto
  sentences: PhotoSentences
  onFocusLost: () => void
}) {
  const countId = useId()
  const blockedId = useId()
  const discarding = useDiscardPhoto(sourceId)
  const banner = useRef<HTMLElement>(null)
  const loseFocus = useEffectEvent(onFocusLost)
  // Also when it began with a photo that another one has replaced since.
  const isCreating = creation?.error === null
  const isBusy = isCreating || discarding.isPending
  const creationError = creation?.photoId === photo.id ? creation.error : null
  // Creating clears a failed discarding, so this is always about the last try.
  const error = discarding.error?.message ?? creationError

  // A layout effect, as it ends while the banner is still on the page.
  useLayoutEffect(() => {
    const element = banner.current
    return () => {
      if (element?.contains(document.activeElement)) loseFocus()
    }
  }, [])

  return (
    <section
      ref={banner}
      aria-label="Pending photo for grammar cards"
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground"
    >
      <h2 className="font-heading text-lg font-semibold text-strong-foreground">
        Photo ready for grammar cards
      </h2>
      <p className="text-sm text-muted-foreground">
        A photo of a grammar lesson is waiting. Choose how many cards to
        generate.
      </p>
      <div className="flex flex-wrap items-end gap-4">
        <img
          src={photoUrl(photo)}
          alt="Pending grammar lesson photo"
          // Both sizes stay automatic, so the limits keep its proportions.
          className="h-auto max-h-80 w-auto max-w-full rounded-lg"
        />
        <div className="flex flex-wrap items-end gap-3">
          <Field className="w-36">
            <FieldLabel htmlFor={countId}>How many cards?</FieldLabel>
            <NativeSelect
              id={countId}
              value={count}
              disabled={isBusy}
              onChange={(event) => chooseCount(Number(event.target.value))}
            >
              {counts.map((count) => (
                <NativeSelectOption key={count} value={count}>
                  {count} cards
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Button
            aria-label="Create grammar cards from this photo"
            disabled={isBusy || isBlocked}
            aria-describedby={isBlocked ? blockedId : undefined}
            // So that the focus stays when creating fails, and that keyboard and
            // screen reader users can learn why it is unavailable.
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={() => {
              discarding.reset()
              create(photo.id)
            }}
          >
            Create grammar cards
          </Button>
          <Button
            variant="outline"
            aria-label="Discard pending photo"
            disabled={isBusy}
            // So that the focus stays when discarding fails.
            focusableWhenDisabled
            className="aria-disabled:opacity-50"
            onClick={() => discarding.mutate()}
          >
            Discard photo
          </Button>
          {isCreating && (
            <Spinner
              aria-label="Generating cards"
              className="size-6 self-center"
            />
          )}
        </div>
      </div>
      {isBlocked && (
        <p id={blockedId} className="text-sm text-muted-foreground">
          Areas are confirmed for another card type. Reload the page to create
          grammar cards.
        </p>
      )}
      {error !== null && (
        <p role="alert" className="text-sm text-destructive-soft">
          {error}
        </p>
      )}
    </section>
  )
}
