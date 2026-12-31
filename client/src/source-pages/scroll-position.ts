import { useLayoutEffect } from "react"

/** How far down the viewer last was, in pixels; forgotten when the app is loaded anew. */
let keptPosition = 0

/**
 * Keeps how far the window is scrolled down from one page of a source to the
 * next, and until the viewer is opened again. `shown` tells whether a page is
 * shown: without one, the shorter document moves the window by itself.
 */
export function useKeptScrollPosition(shown: boolean) {
  // Keeps the browser from scrolling by itself after a reload or going back.
  useLayoutEffect(() => {
    window.history.scrollRestoration = "manual"
    return () => {
      window.history.scrollRestoration = "auto"
    }
  }, [])

  // A layout effect, so a page appears where it stays, and following stops
  // before the browser reports the move caused by its removal.
  useLayoutEffect(() => {
    if (!shown) return
    window.scrollTo({ top: keptPosition })
    const keep = () => {
      keptPosition = window.scrollY
    }
    window.addEventListener("scroll", keep)
    return () => window.removeEventListener("scroll", keep)
  }, [shown])
}
