import { useQuery } from "@tanstack/react-query"
import { UserIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { fetchApi } from "@/lib/api"

/** The gateway's answer for the signed-in owner. */
type UserInfo = {
  email: string
  preferredUsername?: string
  additionalClaims?: { name?: string }
}

/** The name the legacy app shows: the name claim, else the username, else the email. */
function useProfileName() {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => fetchApi<UserInfo>("/oauth2/userinfo"),
    select: (user) =>
      (
        user.additionalClaims?.name ??
        user.preferredUsername ??
        user.email
      ).trim() || undefined,
    staleTime: Infinity,
  })
}

/** "Test User" gives "TU", as Learn Language shows it. */
function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

/** Feature menu items (Sources, Review cards, Settings, Model usage) arrive with their pages. */
export function ProfileMenu() {
  const { data: name } = useProfileName()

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
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
