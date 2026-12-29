import { useState } from "react"
import { ConfirmationDialog } from "@/components/confirmation-dialog"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { pageTitle } from "@/lib/title"
import { useDeleteVoice, useVoices, type Language, type Voice } from "./api"
import { VoiceTable } from "./VoiceTable"

/** The languages in the order of their groups. */
const languages: { code: Language; name: string }[] = [
  { code: "de", name: "German" },
  { code: "hu", name: "Hungarian" },
]

/** The settings page with the voices that read cards aloud. */
export function VoicesPage() {
  const [deleting, setDeleting] = useState<Voice | null>(null)
  // Held here, not in the dialog, which closes before the request finishes.
  const deleteVoice = useDeleteVoice()

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <title>{pageTitle("Voice Settings")}</title>
      <h1 className="font-heading text-2xl font-semibold text-strong-foreground">
        Voice
      </h1>
      <VoiceGroups onDelete={setDeleting} />
      <ConfirmationDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteVoice.mutate(deleting.id)}
      >
        Delete voice "{deleting?.name}" for{" "}
        {languages.find(({ code }) => code === deleting?.language)?.name}?
      </ConfirmationDialog>
    </section>
  )
}

/** The learner's voices, in a table per language that has any. */
function VoiceGroups({ onDelete }: { onDelete: (voice: Voice) => void }) {
  const { voices, isPending } = useVoices()

  if (isPending) {
    return (
      <ul
        aria-label="Loading voices"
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
  if (!voices) return null
  if (!voices.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No voice configurations yet</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }
  return languages
    .map(({ code, name }) => ({
      name,
      voices: voices.filter(({ language }) => language === code),
    }))
    .filter((group) => group.voices.length > 0)
    .map((group) => (
      <VoiceTable
        key={group.name}
        language={group.name}
        voices={group.voices}
        onDelete={onDelete}
      />
    ))
}
