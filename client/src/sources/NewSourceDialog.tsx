import { useEffect, useId, useRef, useState, type DragEvent } from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import {
  CloudUploadIcon,
  Delete02Icon,
  File01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { fetchApi } from "@/lib/api"
import { useEnvironment, type Option } from "@/lib/environment"
import { slugify } from "@/lib/slugify"
import { sourcesKey } from "./useSources"

/**
 * Legacy `CARD_TYPE_OPTIONS`, restricted to the card types the app can study
 * so far. Later backlog items add Speech, Grammar and Simple.
 */
const CARD_TYPE_OPTIONS: Option[] = [
  { code: "vocabulary", displayName: "Vocabulary" },
]

/** The source types the dialog offers so far; later items add the others. */
const OFFERED_SOURCE_TYPES = ["pdf"]

/** The values the dialog edits, with legacy's create defaults. */
type FormModel = {
  name: string
  sourceType: string
  /** The text of the number field: empty stands for no start page. */
  startPage: string
  languageLevel: string
  cardTypes: string[]
  formatType: string
}

const EMPTY_MODEL: FormModel = {
  name: "",
  sourceType: "",
  startPage: "1",
  languageLevel: "",
  cardTypes: [],
  formatType: "",
}

/** The body of `POST /api/source`, as legacy's dialog sends it on create. */
export type NewSource = {
  id: string
  name: string
  sourceType: string | undefined
  fileName: string
  startPage: number | null
  languageLevel: string | undefined
  cardTypes: string[] | undefined
  formatType: string | undefined
  cardLimit: number
  newCardLimit: number
  newCardIntroduction: "DIRECT"
  typingPractice: false
  aiLanguage: "hungarian"
  learningPartnerId: null
  groupId: null
}

function startPageOf(model: FormModel): number | null {
  return model.startPage === "" ? null : Number(model.startPage)
}

const needsFormat = (model: FormModel) => model.cardTypes.includes("vocabulary")

/** Legacy `isValid` in create mode for the PDF source type. */
function isValid(model: FormModel, file: File | null): boolean {
  const startPage = startPageOf(model)
  return (
    model.name !== "" &&
    model.languageLevel !== "" &&
    model.sourceType !== "" &&
    model.cardTypes.length > 0 &&
    (!needsFormat(model) || model.formatType !== "") &&
    (startPage === null || startPage >= 1) &&
    file !== null
  )
}

/** Legacy's create payload: the slug id, the dialog's values and the study setting defaults. */
function newSource(model: FormModel, fileName: string): NewSource {
  return {
    id: slugify(model.name),
    name: model.name,
    sourceType: model.sourceType || undefined,
    fileName,
    startPage: startPageOf(model),
    languageLevel: model.languageLevel || undefined,
    cardTypes: model.cardTypes.length > 0 ? model.cardTypes : undefined,
    formatType: needsFormat(model) ? model.formatType || undefined : undefined,
    cardLimit: 50,
    newCardLimit: 50,
    newCardIntroduction: "DIRECT",
    typingPractice: false,
    aiLanguage: "hungarian",
    learningPartnerId: null,
    groupId: null,
  }
}

/**
 * Legacy `SourceDialogComponent` in create mode, opened from the Sources page.
 * Cancel, Escape and an outside click close it without sending anything.
 * "Create" uploads the file, closes the dialog, creates the source and
 * reloads the list; a failed create is only logged, as in legacy (`fetchApi`
 * shows the error notification).
 */
export function NewSourceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: (source: NewSource) =>
      fetchApi("/api/source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(source),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
    onError: (error) => console.error("Error creating source:", error),
  })
  // An upload that ends after the dialog was closed creates nothing, as
  // legacy ignores a second close.
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  }, [open])

  const save = (source: NewSource) => {
    if (!openRef.current) return
    openRef.current = false
    onOpenChange(false)
    create.mutate(source)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Legacy: 900px wide, at most 95% of the viewport; the content scrolls. */}
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] w-[min(900px,95vw)] max-w-none flex-col gap-0 p-0 sm:max-w-none"
      >
        <NewSourceForm onSave={save} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function NewSourceForm({
  onSave,
  onCancel,
}: {
  onSave: (source: NewSource) => void
  onCancel: () => void
}) {
  const { data: environment } = useEnvironment()
  const [model, setModel] = useState(EMPTY_MODEL)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const nameId = useId()
  const startPageId = useId()

  const update = (changes: Partial<FormModel>) =>
    setModel((current) => ({ ...current, ...changes }))

  const sourceTypes =
    environment?.sourceTypes.filter((type) =>
      OFFERED_SOURCE_TYPES.includes(type.code)
    ) ?? []

  const chooseFile = (chosen: File) => {
    if (!chosen.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Only PDF files are allowed")
      return
    }
    setFile(chosen)
    setUploadError(null)
  }

  const removeFile = () => {
    setFile(null)
    setUploadError(null)
  }

  const create = async () => {
    if (!isValid(model, file)) return
    let fileName = ""
    if (file) {
      setUploading(true)
      setUploadError(null)
      try {
        const body = new FormData()
        body.append("file", file)
        const result = await fetchApi<{ fileName: string }>(
          "/api/source/upload",
          { method: "POST", body }
        )
        fileName = result.fileName
      } catch {
        // Legacy reads its HTTP error (not an `Error`) as "Upload failed".
        setUploadError("Upload failed")
        return
      } finally {
        setUploading(false)
      }
    }
    onSave(newSource(model, fileName))
  }

  return (
    <>
      <DialogHeader className="px-6 pt-6 pb-2">
        <DialogTitle
          render={<h2 />}
          className="text-xl font-semibold text-strong-foreground"
        >
          Add New Source
        </DialogTitle>
      </DialogHeader>
      <form
        className="flex min-h-0 flex-col gap-6 overflow-y-auto p-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <FormSection title="General">
          <FormGrid>
            <Field>
              <FieldLabel htmlFor={nameId}>
                Name
                <RequiredMark />
              </FieldLabel>
              <Input
                id={nameId}
                value={model.name}
                onChange={(event) => update({ name: event.target.value })}
              />
            </Field>
          </FormGrid>
        </FormSection>

        <FormSection title="Classification">
          <FormGrid>
            <SelectField
              label="Card Types"
              multiple
              options={CARD_TYPE_OPTIONS}
              value={model.cardTypes}
              onChange={(cardTypes) => update({ cardTypes })}
            />
            <SelectField
              label="Language Level"
              required
              options={environment?.languageLevels ?? []}
              value={model.languageLevel}
              onChange={(languageLevel) => update({ languageLevel })}
            />
            <SelectField
              label="Source Type"
              required
              options={sourceTypes}
              value={model.sourceType}
              onChange={(sourceType) => update({ sourceType })}
            />
            {needsFormat(model) && (
              <SelectField
                label="Format Type"
                options={environment?.sourceFormatTypes ?? []}
                value={model.formatType}
                onChange={(formatType) => update({ formatType })}
              />
            )}
          </FormGrid>
        </FormSection>

        <FormSection title="Content">
          {model.sourceType === "pdf" ? (
            <>
              <DropZone
                file={file}
                uploading={uploading}
                error={uploadError}
                onFile={chooseFile}
                onRemove={removeFile}
              />
              <FormGrid>
                <Field>
                  <FieldLabel htmlFor={startPageId}>Start Page</FieldLabel>
                  <Input
                    id={startPageId}
                    type="number"
                    value={model.startPage}
                    onChange={(event) =>
                      update({ startPage: event.target.value })
                    }
                    className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </Field>
              </FormGrid>
            </>
          ) : (
            <p className="rounded-lg bg-secondary p-4 text-center text-muted-foreground">
              Images will be added from the page view after creating the source.
            </p>
          )}
        </FormSection>
      </form>
      <DialogFooter className="flex-row justify-end px-6 py-4">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!isValid(model, file)} onClick={create}>
          Create
        </Button>
      </DialogFooter>
    </>
  )
}

function FormSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[13px] font-medium tracking-wide text-primary uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

/** Two columns from 600px, one below, as legacy's `.form-grid`. */
function FormGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-3 min-[600px]:grid-cols-2">
      {children}
    </div>
  )
}

/** Legacy's required marker after a label, outside its accessible name. */
function RequiredMark() {
  return (
    <span aria-hidden className="-ms-2">
      *
    </span>
  )
}

type SelectFieldProps = {
  label: string
  options: Option[]
  /** Marks the label as legacy marks a `required` field. */
  required?: boolean
} & (
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void }
)

/** A labelled select whose options show their display names, as `mat-select`. */
function SelectField({
  label,
  options,
  required,
  multiple,
  value,
  onChange,
}: SelectFieldProps) {
  const items = options.map((option) => ({
    value: option.code,
    label: option.displayName,
  }))
  return (
    <Select
      items={items}
      multiple={multiple}
      value={multiple ? value : value || null}
      onValueChange={(next) =>
        (onChange as (value: unknown) => void)(next ?? "")
      }
    >
      <Field>
        <SelectPrimitive.Label className="text-sm leading-snug font-medium">
          {label}
          {required && <span aria-hidden>*</span>}
        </SelectPrimitive.Label>
        <SelectTrigger className="h-10 w-full rounded-lg bg-card">
          <SelectValue>
            {(selected: string | string[] | null) =>
              (Array.isArray(selected) ? selected : [selected])
                .map(
                  (code) =>
                    options.find((option) => option.code === code)?.displayName
                )
                .filter(Boolean)
                .join(", ")
            }
          </SelectValue>
        </SelectTrigger>
      </Field>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Legacy's PDF drop zone: drop or browse one PDF, then its name, size and "Remove file". */
function DropZone({
  file,
  uploading,
  error,
  onFile,
  onRemove,
}: {
  file: File | null
  uploading: boolean
  error: string | null
  onFile: (file: File) => void
  onRemove: () => void
}) {
  const [dragging, setDragging] = useState(false)

  const onDrag = (event: DragEvent, over: boolean) => {
    event.preventDefault()
    event.stopPropagation()
    setDragging(over)
  }

  return (
    <div
      className={cn(
        "rounded-lg border-2 border-dashed border-input bg-secondary p-8 text-center transition-colors",
        dragging && "border-primary bg-primary/10",
        file && "border-primary bg-card"
      )}
      onDragOver={(event) => onDrag(event, true)}
      onDragLeave={(event) => onDrag(event, false)}
      onDrop={(event) => {
        onDrag(event, false)
        const dropped = event.dataTransfer?.files?.[0]
        if (dropped) onFile(dropped)
      }}
    >
      {file ? (
        <div className="flex items-center gap-3 p-2">
          <HugeiconsIcon
            icon={File01Icon}
            className="size-10 shrink-0 text-primary"
          />
          <div className="min-w-0 flex-1 text-left">
            <p className="font-medium break-all text-strong-foreground">
              {file.name}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove file"
            onClick={onRemove}
          >
            <HugeiconsIcon icon={Delete02Icon} />
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <HugeiconsIcon
            icon={CloudUploadIcon}
            className="size-12 text-primary"
          />
          <p>
            Drag and drop a PDF file here or{" "}
            <label className="cursor-pointer font-medium text-primary underline has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
              browse
              <input
                type="file"
                accept=".pdf"
                aria-label="Upload PDF file"
                className="sr-only"
                onChange={(event) => {
                  const chosen = event.target.files?.[0]
                  if (chosen) onFile(chosen)
                  // Choosing the same file again after removing it fires again.
                  event.target.value = ""
                }}
              />
            </label>
          </p>
          <p className="text-xs text-muted-foreground">PDF files only</p>
        </div>
      )}
      {uploading && (
        <Progress
          value={null}
          aria-label="Uploading"
          className="mt-3 [&_[data-slot=progress-indicator]]:w-full [&_[data-slot=progress-indicator]]:animate-pulse [&_[data-slot=progress-track]]:h-1"
        />
      )}
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  )
}
