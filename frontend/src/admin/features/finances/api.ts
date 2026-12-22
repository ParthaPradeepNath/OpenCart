import { useQuery } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type InvoiceRow = {
  id: string;
  invoiceNo: string;
  status: string;
  totalCents: number;
  issuedAt: string;
  dueAt: string | null;
  paidAt: string | null;
  orderId: string | null;
  orderNo: string | null;
  customerName: string;
  customerEmail: string;
};

export type InvoiceDetail = InvoiceRow & {
  order: {
    id: string;
    orderNo: string;
    createdAt: string;
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    shippingAddress: {
      line1: string;
      city: string;
      region: string;
      postalCode: string;
      country: string;
    } | null;
  } | null;
  customer: { name: string; email: string } | null;
  items: {
    id: string;
    name: string;
    sku: string;
    qty: number;
    unitPriceCents: number;
  }[];
};

export type TransactionRow = {
  id: string;
  provider: string;
  providerRef: string;
  amountCents: number;
  feeCents: number;
  netCents: number;
  status: string;
  createdAt: string;
  orderId: string | null;
  orderNo: string | null;
};

export type SalesReport = {
  window: { from: string; to: string; days: number };
  series: { day: string; revenue: number; profit: number; orders: number }[];
  byCategory: { name: string; revenue: number; units: number }[];
  byChannel: { name: string; revenue: number; orders: number }[];
  byProduct: {
    id: string;
    name: string;
    sku: string;
    units: number;
    revenue: number;
  }[];
  totals: { revenue: number; tax: number; shipping: number; orders: number };
  refunds: { count: number; amount: number };
};

export function useInvoices(query: {
  page: number;
  pageSize: number;
  q?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ["invoices", query],
    queryFn: () =>
      api.get<{
        items: InvoiceRow[];
        total: number;
        pageCount: number;
        page: number;
      }>("/api/invoices", { ...query }),
    placeholderData: (previous) => previous,
  });
}

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: ["invoice", id],
    queryFn: () => api.get<InvoiceDetail>(`/api/invoices/${id}`),
    enabled: Boolean(id),
  });
}

export function useTransactions(query: {
  page: number;
  pageSize: number;
  q?: string;
  from?: string;
  to?: string;
}) {
  return useQuery({
    queryKey: ["transactions", query],
    queryFn: () =>
      api.get<{
        items: TransactionRow[];
        total: number;
        pageCount: number;
        page: number;
        totals: { gross: number; fees: number; net: number };
      }>("/api/transactions", { ...query }),
    placeholderData: (previous) => previous,
  });
}

export function useFinanceSummary() {
  return useQuery({
    queryKey: ["finance", "summary"],
    queryFn: () =>
      api.get<{
        invoices: { open: number; paid: number; outstanding: number };
        payments: { gross: number; fees: number; net: number; count: number };
      }>("/api/finances/summary"),
    staleTime: 30_000,
  });
}

export function useSalesReport(preset: string) {
  return useQuery({
    queryKey: ["reports", "sales", preset],
    queryFn: () => api.get<SalesReport>("/api/reports/sales", { preset }),
  });
}
