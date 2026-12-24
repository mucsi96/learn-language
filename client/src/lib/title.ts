const appTitle = "Learn language"

/** The browser tab title: the app's name, after the page's own title if it has one. */
export function pageTitle(page?: string): string {
  return page ? `${page} | ${appTitle}` : appTitle
}
