import type {
  Page,
  ProductInput,
  ProductListItem,
  ProductListQuery,
  ProductStatus,
} from "@opencart/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type Category = { id: string; name: string; slug: string };

export type ProductsQuery = {
  page: number;
  pageSize: number;
  q?: string;
  status?: ProductStatus;
  categoryId?: string;
  sort?: string;
  order?: "asc" | "desc";
};

export function useProducts(query: ProductsQuery) {
  return useQuery({
    queryKey: ["products", query],
    queryFn: () =>
      api.get<Page<ProductListItem>>("/api/products", { ...query }),
    placeholderData: (previous) => previous,
    staleTime: 15_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<{ items: Category[] }>("/api/categories"),
    select: (data) => data.items,
    staleTime: 5 * 60_000,
  });
}

export function useCreateProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) =>
      api.post<ProductListItem>("/api/products", input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUpdateProduct(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ProductInput>) =>
      api.patch(`/api/products/${id}`, input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: ["product", id] });
    },
  });
}

export function useUploadProductImage(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) =>
      api.upload<ProductListItem>(`/api/products/${id}/image`, file),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: ["product", id] });
    },
  });
}

export function useRemoveProductImage(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete<ProductListItem>(`/api/products/${id}/image`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["products"] });
      void client.invalidateQueries({ queryKey: ["product", id] });
    },
  });
}

export function useArchiveProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/api/products/${id}/archive`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useProduct(id: string | null) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () =>
      api.get<ProductListItem & ProductInput>(`/api/products/${id}`),
    enabled: Boolean(id),
  });
}

export type { ProductListQuery };
