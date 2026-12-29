import { Toaster as Sonner, type ToasterProps } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkCircle02Icon,
  InformationCircleIcon,
  Alert02Icon,
  MultiplicationSignCircleIcon,
  Loading03Icon,
} from "@hugeicons/core-free-icons"

/** `distance` from the screen's edges, or from the device's own areas there. */
const clearOfDevice = (distance: string) => ({
  right: `calc(${distance} + env(safe-area-inset-right))`,
  bottom: `calc(${distance} + env(safe-area-inset-bottom))`,
  left: `calc(${distance} + env(safe-area-inset-left))`,
})

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // The app is dark-only (<html class="dark">).
      theme="dark"
      className="toaster group"
      // Listed, not stacked: a success must not hide an error before it.
      expand
      // Sonner's own distances, on wide screens and on phones.
      offset={clearOfDevice("24px")}
      mobileOffset={clearOfDevice("16px")}
      icons={{
        success: (
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            strokeWidth={2}
            className="size-4"
          />
        ),
        info: (
          <HugeiconsIcon
            icon={InformationCircleIcon}
            strokeWidth={2}
            className="size-4"
          />
        ),
        warning: (
          <HugeiconsIcon
            icon={Alert02Icon}
            strokeWidth={2}
            className="size-4"
          />
        ),
        error: (
          <HugeiconsIcon
            icon={MultiplicationSignCircleIcon}
            strokeWidth={2}
            className="size-4"
          />
        ),
        loading: (
          <HugeiconsIcon
            icon={Loading03Icon}
            strokeWidth={2}
            className="size-4 animate-spin"
          />
        ),
      }}
      style={
        {
          // DESIGN.md: toasts use the inverse surface.
          "--normal-bg": "var(--inverse)",
          "--normal-text": "var(--inverse-foreground)",
          "--normal-border": "var(--inverse)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          // Outweighs sonner's own dark-theme description color, which is
          // light and unreadable on the inverse surface.
          description: "text-inverse-foreground!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
