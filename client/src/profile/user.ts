/** The gateway's answer for the signed-in learner. */
export type UserInfo = {
  email?: string | null
  preferredUsername?: string | null
  additionalClaims?: { name?: string | null }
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
