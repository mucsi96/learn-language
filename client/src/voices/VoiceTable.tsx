import { useId } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Voice } from "./api"

/** The voices for one language, in the order given, under the language's name. */
export function VoiceTable({
  language,
  voices,
}: {
  /** The language's name. */
  language: string
  voices: Voice[]
}) {
  const headingId = useId()
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h2
        id={headingId}
        className="font-heading text-lg font-semibold text-strong-foreground"
      >
        {language}
      </h2>
      <Table aria-labelledby={headingId}>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Model</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {voices.map((voice) => (
            <TableRow key={voice.id}>
              <TableCell className="min-w-40 break-words whitespace-normal">
                {voice.name}
              </TableCell>
              <TableCell>{categoryName(voice.category)}</TableCell>
              <TableCell>{voice.model}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

/** ElevenLabs calls the voices it provides itself "premade". */
function categoryName(category: string | null): string | null {
  return category === "premade" ? "default" : category
}
