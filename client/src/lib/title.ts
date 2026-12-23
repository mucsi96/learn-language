import { useEffect } from "react"

const APP_TITLE = "Learn language"

/** Sets the document title as Learn Language does: "<page> | Learn language", or the app's name. */
export function useDocumentTitle(pageTitle?: string) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${APP_TITLE}` : APP_TITLE
  }, [pageTitle])
}
