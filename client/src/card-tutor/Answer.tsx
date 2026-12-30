/** What the AI is asked to put a German word or phrase between. */
const germanPart = /\*\*(.+?)\*\*/

/** An answer as the AI wrote it, its German words highlighted instead of marked. */
export function Answer({ text }: { text: string }) {
  // Splitting at a pattern with a group puts what the group matched at every odd place.
  const parts = text.split(germanPart)
  return (
    <p className="whitespace-pre-wrap">
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} lang="de" className="text-warn-soft">
            {part}
          </strong>
        ) : (
          part
        )
      )}
    </p>
  )
}
