import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

/**
 * The choice "Document" between the PDFs of a source. `shown` is the one the
 * page belongs to; when the source does not have it, the field asks for another.
 *
 * A native select, as opening the app's other one with the keyboard would scroll
 * the window back to the field.
 */
export function DocumentField({
  fileNames,
  shown,
  onChoose,
}: {
  fileNames: string[]
  shown: string | undefined
  onChoose: (fileName: string) => void
}) {
  const isKnown = shown !== undefined && fileNames.includes(shown)
  return (
    <NativeSelect
      aria-label="Document"
      value={isKnown ? shown : ""}
      onChange={(event) => onChoose(event.target.value)}
      className="w-full sm:w-64"
    >
      {!isKnown && (
        <NativeSelectOption value="" hidden disabled>
          Choose a PDF
        </NativeSelectOption>
      )}
      {fileNames.map((fileName) => (
        <NativeSelectOption key={fileName} value={fileName}>
          {fileName}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
