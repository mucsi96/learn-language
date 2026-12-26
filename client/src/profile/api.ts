import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"
import type { UserInfo } from "./user"

/**
 * The signed-in learner's profile from the gateway, seen through `select`.
 * Asked once per page load.
 */
export function useUserInfo<T>(select: (user: UserInfo) => T) {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => fetchApi<UserInfo>("/oauth2/userinfo"),
    select,
    staleTime: Infinity,
  })
}
