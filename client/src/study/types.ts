/** The card states stored by the server. */
export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING"

export type ExampleImage = {
  id: string
  isFavorite?: boolean
  model?: string
  description?: string
}

export type Example = {
  de: string | null
  en: string | null
  hu: string | null
  ch: string | null
  isSelected?: boolean
  images: ExampleImage[] | null
}

/** The fields of a card's `data` the study page reads. */
export type CardData = {
  word: string | null
  type: string | null
  gender?: string
  translation: Record<string, string | undefined> | null
  forms: string[] | null
  examples: Example[] | null
}

/** A card of `GET .../current-card`, with its dates read as UTC. */
export type Card = {
  id: string
  type: string
  data: CardData
  due: Date
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  learningSteps: number
  reps: number
  lapses: number
  state: CardState
  lastReview: Date | null
}

/** `GET /api/source/{sourceId}/study-session/current-card`. */
export type StudySessionCard = {
  card: Card
  learningPartnerId: number | null
  studyMode: string
  queue: { id: string; state: CardState }[]
}
