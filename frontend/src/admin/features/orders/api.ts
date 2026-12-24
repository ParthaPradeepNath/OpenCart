import type {
  OrderDetail,
  OrderListItem,
  OrderStatus,
  Page,
} from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type OrdersQuery = {
  page: number;
  pageSize: number;
  q?: string;
  status?: OrderStatus;
  paymentStatus?: string;
  channel?: string;
  from?: string;
  to?: string;
};

export function useOrders(query: OrdersQuery) {
  return useQuery({
    queryKey: ["orders", "list", query],
    queryFn: () => api.get<Page<OrderListItem>>("/api/orders", { ...query }),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: ["orders", "detail", id],
    queryFn: () => api.get<OrderDetail>(`/api/orders/${id}`),
    enabled: Boolean(id),
  });
}

export function useUpdateOrderStatus(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      status: OrderStatus;
      carrier?: string;
      trackingNo?: string;
      note?: string;
    }) => api.patch<OrderDetail>(`/api/orders/${id}/status`, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["orders"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCollectCash(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.post<OrderDetail>(`/api/orders/${id}/collect-cash`, {}),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["orders"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
      void client.invalidateQueries({ queryKey: ["invoices"] });
      void client.invalidateQueries({ queryKey: ["finances"] });
    },
  });
}

export function useRefundOrder(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { amountCents: number; reason: string }) =>
      api.patch<OrderDetail>(`/api/orders/${id}/refund`, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["orders"] });
      void client.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
