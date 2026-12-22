import type { Discount, DiscountSummary, Page } from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type DiscountInput = {
  code: string;
  type: "percent" | "fixed" | "free_shipping";
  value: number;
  minSpendCents: number;
  usageLimit: number | null;
  perCustomerLimit: number;
  firstOrderOnly: boolean;
  scope: "all" | "products" | "categories";
  startsAt: string;
  endsAt: string | null;
  enabled: boolean;
};

export function useDiscounts(query: {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ["discounts", "list", query],
    queryFn: () => api.get<Page<Discount>>("/api/discounts", { ...query }),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });
}

export function useDiscountSummary() {
  return useQuery({
    queryKey: ["discounts", "summary"],
    queryFn: () => api.get<DiscountSummary>("/api/discounts/summary"),
    staleTime: 30_000,
  });
}

export function useCreateDiscount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: DiscountInput) =>
      api.post<Discount>("/api/discounts", input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["discounts"] }),
  });
}

export function useUpdateDiscount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<DiscountInput>;
    }) => api.patch<Discount>(`/api/discounts/${id}`, input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["discounts"] }),
  });
}

export function useDeleteDiscount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/discounts/${id}`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["discounts"] }),
  });
}
