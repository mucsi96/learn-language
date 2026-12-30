import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateSource } from "./api"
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

/** Stays open with its values when creating fails, so the learner can retry. */
function AddSourceForm({ onCreated }: { onCreated: () => void }) {
  const createSource = useCreateSource()
  return (
    <SourceForm
      initial={emptySourceForm}
      submitLabel="Create"
      submitting={createSource.isPending}
      onSubmit={(settings) =>
        createSource.mutate(
          { ...settings, sourceType: "JSON" },
          { onSuccess: onCreated }
        )
      }
    />
  )
}
