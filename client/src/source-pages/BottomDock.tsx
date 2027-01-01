import { useEffect, useState, type ReactNode, type RefObject } from "react"

/**
 * Keeps its `children`, one below the other, at the bottom of the screen however
 * far the page is scrolled. Placed at the end of a page, it takes as much room
 * there, so that end can be scrolled clear of it. Beside its children the page
 * can be used as if it were not there.
 *
 * The dock itself, which `ref` gives, can get the focus from code when a control
 * in it goes away.
 */
export function BottomDock({
  ref,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const dock = ref.current
    if (!dock) return
    const observer = new ResizeObserver(() => setHeight(dock.offsetHeight))
    observer.observe(dock)
    return () => observer.disconnect()
  }, [ref])

  return (
    <>
      <div aria-hidden style={{ height }} />
      <div
        ref={ref}
        tabIndex={-1}
        className="pointer-events-none fixed right-[calc(env(safe-area-inset-right)+--spacing(4))] bottom-[calc(env(safe-area-inset-bottom)+--spacing(4))] left-[calc(env(safe-area-inset-left)+--spacing(4))] z-10 flex flex-col items-end gap-3 rounded-lg outline-none *:pointer-events-auto focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {children}
      </div>
    </>
  )
}
