import { useQuery } from "@tanstack/react-query";

import { currentUser } from "@/features/auth/services/auth-service";

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: currentUser,
    staleTime: 60_000,
  });
}
