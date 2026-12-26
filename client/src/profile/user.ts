/** The gateway's answer for the signed-in learner. */
export type UserInfo = {
  email?: string | null
  preferredUsername?: string | null
  /** `given_name` is the learner's first name, `name` their full name. */
  additionalClaims?: { given_name?: string | null; name?: string | null }
}

/**
 * The first name from the sign-in when it is not blank, else the first word
 * of the full name when that is not blank, else "Me".
 */
export function firstName(user: UserInfo): string {
  const given = user.additionalClaims?.given_name?.trim()
  if (given) return given
  const [first] = (user.additionalClaims?.name ?? "").trim().split(/\s+/)
  return first || "Me"
}

/**
 * The full name, else the user name, else the email address, trimmed. Only a
 * missing value falls back: one that is provided but blank stays blank.
 */
export function displayedName(user: UserInfo): string {
  return (
    user.additionalClaims?.name ??
    user.preferredUsername ??
    user.email ??
    ""
  ).trim()
}

/** The first character of each word, upper-cased: "anna maria Schmidt" gives "AMS". */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase())
    .join("")
}
