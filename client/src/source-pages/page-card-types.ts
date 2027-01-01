import type { CardType } from "@/cards/card-import"

const pageCardTypes = [
  "VOCABULARY",
  "SPEECH",
  "GRAMMAR",
] as const satisfies readonly CardType[]

/** A card type whose cards can be made from a page. */
export type PageCardType = (typeof pageCardTypes)[number]

/** Whether cards of the type can be made from a page. */
export const isPageCardType = (cardType: string): cardType is PageCardType =>
  pageCardTypes.some((type) => type === cardType)

/** The only one of a source's `cardTypes`, if its cards can be made from a page. */
export function onlyPageCardType(cardTypes: string[]): PageCardType | null {
  const [first, ...others] = cardTypes
  return others.length === 0 && first !== undefined && isPageCardType(first)
    ? first
    : null
}
