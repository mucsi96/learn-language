/**
 * A card being edited: `draft` is what the page shows, `saveable` what
 * "Update" saves - the last draft that could be saved, or the card as opened,
 * so a card never loses the fields it needs. `opened` is the card as opened and
 * `saved` the version last saved on this page, if any. `saveDue` asks for a
 * save as by "Update" without a click, because the new pictures of a click are
 * finished.
 */
export type EditState<T> = {
  draft: T
  saveable: T
  opened: T
  saved?: T
  saveDue: boolean
}

/** The editing state of a card just opened: nothing saved yet. */
export function startEditing<T>(card: T): EditState<T> {
  return { draft: card, saveable: card, opened: card, saveDue: false }
}

/**
 * The state once the page shows `draft`: `saveable` follows it only while
 * `canSave(draft)`.
 */
export function change<T>(
  state: EditState<T>,
  draft: T,
  canSave: (draft: T) => boolean
): EditState<T> {
  return {
    ...state,
    draft,
    saveable: canSave(draft) ? draft : state.saveable,
  }
}

/** The state once the new pictures of a click are finished: it is to be saved. */
export function finishPictures<T>(state: EditState<T>): EditState<T> {
  return { ...state, saveDue: true }
}

/** The state once the save that was due has begun. */
export function startDueSave<T>(state: EditState<T>): EditState<T> {
  return { ...state, saveDue: false }
}

/** The state once `card`, a version "Update" sent, has been saved. */
export function markSaved<T>(state: EditState<T>, card: T): EditState<T> {
  return { ...state, saved: card }
}

/**
 * Whether "Update" has something to save: every change that could be saved
 * yields a new version, so a version is compared by identity and changing a
 * field back still counts as a change.
 */
export function needsSaving<T>({ saveable, saved }: EditState<T>): boolean {
  return saveable !== saved
}

/** The version last saved: on this page, else the card as opened. */
export function lastSaved<T>({ opened, saved }: EditState<T>): T {
  return saved ?? opened
}

/**
 * Whether the card has changes that could be saved and are not. Unlike with
 * `needsSaving`, a card just opened has none.
 */
export function hasChanges<T>(state: EditState<T>): boolean {
  return state.saveable !== lastSaved(state)
}

/**
 * Whether the card can be approved: `canApprove` holds both for the draft and
 * for the version that would be saved, which differ only while the draft cannot
 * be saved.
 */
export function canBeApproved<T>(
  { draft, saveable }: EditState<T>,
  canApprove: (draft: T) => boolean
): boolean {
  return canApprove(draft) && canApprove(saveable)
}
