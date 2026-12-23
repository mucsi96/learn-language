/** Legacy `gender-translations.ts`: the hidden gender text and the word's colour. */
const GENDERS: Record<string, { name: string; className: string }> = {
  MASCULINE: { name: "Masculine", className: "text-gender-masculine" },
  FEMININE: { name: "Feminine", className: "text-gender-feminine" },
  NEUTER: { name: "Neuter", className: "text-gender-neuter" },
}

export function genderInfo(gender: string | null | undefined) {
  return gender ? GENDERS[gender] : undefined
}
