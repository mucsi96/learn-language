/**
 * A card being edited: `draft` is what the page shows, `saveable` what
 * "Update" saves - the last draft that could be saved, or the card as opened,
 * so a card never loses the fields it needs.
 */
export type EditState<T> = { draft: T; saveable: T }

/** The editing state of a card just opened. */
export function startEditing<T>(card: T): EditState<T> {
  return { draft: card, saveable: card }
}

/**
 * The state once the page shows `draft`: `saveable` follows it only while
 * `canSave(draft)`.
 */
export function change<T>(
  { saveable }: EditState<T>,
  draft: T,
  canSave: (draft: T) => boolean
): EditState<T> {
  return { draft, saveable: canSave(draft) ? draft : saveable }
}
