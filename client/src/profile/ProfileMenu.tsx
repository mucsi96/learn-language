import type { ReactNode } from "react"
import { UserIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { AppLink } from "@/components/nav-link"
import { useUserInfo } from "./api"
import { displayedName, initials } from "./user"

/** The menu of the header, with the current page's own entries, `children`, on top. */
export function ProfileMenu({ children }: { children?: ReactNode }) {
  const { data: name } = useUserInfo(displayedName)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Profile menu"
        className="flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Avatar>
          <AvatarFallback className="font-medium text-strong-foreground">
            {name ? (
              initials(name)
            ) : (
              <HugeiconsIcon icon={UserIcon} strokeWidth={2} />
            )}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        {children}
        {name && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-sm text-strong-foreground">
              {name}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
        )}
        <DropdownMenuGroup>
          <DropdownMenuItem render={<AppLink href="/sources" />}>
            Sources
          </DropdownMenuItem>
          <DropdownMenuItem render={<AppLink href="/cards-in-review" />}>
            Review cards
          </DropdownMenuItem>
          <DropdownMenuItem render={<AppLink href="/settings" />}>
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem render={<AppLink href="/model-usage" />}>
            Model usage
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
