import type { DashboardSummary } from "@opencart/shared";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type RangeState = {
  preset: "7d" | "30d" | "90d" | "12m";
  from?: string;
  to?: string;
};

export function useDashboardSummary(range: RangeState) {
  return useQuery({
    queryKey: ["dashboard", "summary", range],
    queryFn: () =>
      api.get<DashboardSummary>("/api/dashboard/summary", {
        preset: range.preset,
        from: range.from,
        to: range.to,
      }),
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });
}
