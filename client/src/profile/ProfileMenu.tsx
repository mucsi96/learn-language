import { useQuery } from "@tanstack/react-query"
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
import { fetchApi } from "@/lib/api"
import { displayedName, initials, type UserInfo } from "./user"

function useDisplayedName() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => fetchApi<UserInfo>("/oauth2/userinfo"),
    select: displayedName,
    staleTime: Infinity,
  })
}

export function ProfileMenu() {
  const { data: name } = useDisplayedName()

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
          <DropdownMenuItem render={<AppLink href="/settings" />}>
            Settings
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
