import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateSource, useUploadPdf, type NewSource } from "./api"
import { emptySourceForm, SourceForm } from "./SourceForm"

export function AddSourceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Source</DialogTitle>
        </DialogHeader>
        {/* Rendered only while open, so every opening starts with an empty form. */}
        <AddSourceForm onCreated={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Uploads the chosen PDF, if any, before it creates the source. It stays open
 * with its values when either fails, so the learner can retry.
 */
function AddSourceForm({ onCreated }: { onCreated: () => void }) {
  const uploadPdf = useUploadPdf()
  const createSource = useCreateSource()

  function create(source: NewSource) {
    createSource.mutate(source, { onSuccess: onCreated })
  }

  return (
    <SourceForm
      initial={emptySourceForm}
      submitLabel="Create"
      submitting={uploadPdf.isPending || createSource.isPending}
      onSubmit={(settings, pdf) => {
        if (pdf === null) {
          create({ ...settings, sourceType: "JSON" })
        } else {
          uploadPdf.mutate(pdf, {
            onSuccess: () =>
              create({ ...settings, sourceType: "PDF", fileName: pdf.name }),
          })
        }
      }}
    />
  )
}
