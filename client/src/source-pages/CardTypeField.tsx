import { cardTypes, type CardType } from "@/cards/card-import"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { isPageCardType, type PageCardType } from "./page-card-types"

/**
 * The choice "Card type" between the `offered` card types of a source. Those
 * whose cards cannot be made from a page are listed as unavailable. It asks for
 * one while none is `chosen`, and cannot be changed while it `isLocked`.
 *
 * A native select for the same reason as the choice "Document" beside it.
 */
export function CardTypeField({
  offered,
  chosen,
  isLocked,
  onChoose,
}: {
  offered: CardType[]
  chosen: PageCardType | null
  isLocked: boolean
  onChoose: (cardType: PageCardType) => void
}) {
  return (
    <NativeSelect
      aria-label="Card type"
      value={chosen ?? ""}
      disabled={isLocked}
      onChange={(event) => onChoose(event.target.value as PageCardType)}
      className="w-full sm:w-52"
    >
      {chosen === null && (
        <NativeSelectOption value="" hidden disabled>
          Choose a card type
        </NativeSelectOption>
      )}
      {offered.map((type) => (
        <NativeSelectOption
          key={type}
          value={type}
          disabled={!isPageCardType(type)}
        >
          {cardTypes[type].label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  )
}
