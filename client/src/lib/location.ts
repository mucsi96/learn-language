import { useSyncExternalStore } from "react"

/**
 * The page URL as React state: the path picks the page, and the query holds a
 * page's own state, such as a list's filters.
 */
export function usePathname(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname)
}

export function useSearch(): string {
  return useSyncExternalStore(subscribe, () => window.location.search)
}

/**
 * How often `navigate` has added a history entry. It tells following a link to
 * the page already shown, which its URL does not.
 */
export function useVisit(): number {
  return useSyncExternalStore(subscribe, () => visits)
}

let visits = 0

/**
 * Goes to `url` without a reload. `replace` changes the current history entry
 * instead of adding one; `state` is kept with an added entry.
 */
export function navigate(
  url: string,
  { replace = false, state = null }: { replace?: boolean; state?: unknown } = {}
): void {
  if (replace) {
    window.history.replaceState(window.history.state, "", url)
  } else {
    window.history.pushState(state, "", url)
    visits += 1
  }
  listeners.forEach((listener) => listener())
}

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener("popstate", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("popstate", listener)
  }
}
