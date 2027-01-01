import { useEffectEvent, useLayoutEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { photoUrl, useDiscardPhoto, type PendingPhoto } from "./api"

/**
 * Shows the `photo` of a grammar lesson that waits at the source, and lets the
 * learner discard it. Each photo needs a banner of its own (a `key`), as an error
 * is about the photo it was shown for. `onFocusLost` is called when the banner goes
 * away with the focus in it.
 */
export function PendingPhotoBanner({
  sourceId,
  photo,
  onFocusLost,
}: {
  sourceId: string
  photo: PendingPhoto
  onFocusLost: () => void
}) {
  const discarding = useDiscardPhoto(sourceId)
  const banner = useRef<HTMLElement>(null)
  const loseFocus = useEffectEvent(onFocusLost)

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
      <div className="flex flex-wrap items-end gap-4">
        <img
          src={photoUrl(photo)}
          alt="Pending grammar lesson photo"
          // Both sizes stay automatic, so the limits keep its proportions.
          className="h-auto max-h-80 w-auto max-w-full rounded-lg"
        />
        <Button
          variant="outline"
          aria-label="Discard pending photo"
          disabled={discarding.isPending}
          // So that the focus stays when discarding fails.
          focusableWhenDisabled
          className="aria-disabled:opacity-50"
          onClick={() => discarding.mutate()}
        >
          Discard photo
        </Button>
      </div>
      {discarding.isError && (
        <p role="alert" className="text-sm text-destructive-soft">
          {discarding.error.message}
        </p>
      )}
    </section>
  )
}
