import { StarIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { useRateCall, type Call } from "./api"

const allStars = [1, 2, 3, 4, 5]

/** The learner's rating of a call, as stars that change it; the star that is the rating clears it. */
export function Rating({ call }: { call: Call }) {
  const rateCall = useRateCall()
  const { id, rating } = call
  return (
    <div
      role="group"
      aria-label={
        rating === null ? "Not rated" : `Rating: ${rating} of 5 stars`
      }
      className="flex w-fit"
      // A click on the row would open or close the response.
      onClick={(event) => event.stopPropagation()}
    >
      {allStars.map((star) => (
        <Button
          key={star}
          variant="ghost"
          size="icon-xs"
          aria-label={`Rate ${star} stars`}
          aria-pressed={star === rating}
          onClick={() =>
            rateCall.mutate({ id, rating: star === rating ? null : star })
          }
        >
          <HugeiconsIcon
            icon={StarIcon}
            strokeWidth={2}
            aria-hidden
            className={cn(
              "size-4",
              rating !== null && star <= rating
                ? "fill-current text-primary"
                : "text-muted-foreground"
            )}
          />
        </Button>
      ))}
    </div>
  )
}
