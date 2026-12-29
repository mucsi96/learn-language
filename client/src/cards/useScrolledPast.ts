import { useEffectEvent, useLayoutEffect, type RefObject } from "react"

/**
 * Calls `onPassed` each time the element, having been in view, no longer is,
 * whether it was scrolled past up or down. Going to another page is no passing.
 */
export function useScrolledPast(
  ref: RefObject<Element | null>,
  onPassed: () => void
) {
  const pass = useEffectEvent(onPassed)

  // A layout effect, so it stops before the browser reports an element removed
  // with its page as out of view.
  useLayoutEffect(() => {
    if (!ref.current) return
    let inView = false
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting } of entries) {
        if (inView && !isIntersecting) pass()
        inView = isIntersecting
      }
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
}
