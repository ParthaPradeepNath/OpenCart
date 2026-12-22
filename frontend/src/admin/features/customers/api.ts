import type { CustomerDetail, CustomerListItem, Page } from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export function useCustomers(query: {
  page: number;
  pageSize: number;
  q?: string;
  segment?: string;
}) {
  return useQuery({
    queryKey: ["customers", "list", query],
    queryFn: () =>
      api.get<Page<CustomerListItem>>("/api/customers", { ...query }),
    placeholderData: (previous) => previous,
    staleTime: 20_000,
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: ["customers", "detail", id],
    queryFn: () => api.get<CustomerDetail>(`/api/customers/${id}`),
    enabled: Boolean(id),
  });
}

export function useUpdateCustomer(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      segment?: string;
      tags?: string[];
      notes?: string | null;
      emailOptIn?: boolean;
    }) => api.patch<CustomerDetail>(`/api/customers/${id}`, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}

export function useAnonymiseCustomer(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/api/customers/${id}/anonymise`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["customers"] }),
  });
}
