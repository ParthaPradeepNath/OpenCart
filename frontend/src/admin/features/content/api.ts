import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type ContentItem = {
  id: string;
  kind: "page" | "post";
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  status: "draft" | "published";
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
};

export type ContentInput = {
  kind: "page" | "post";
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  status: "draft" | "published";
};

export function useContent(filters: {
  kind?: string;
  status?: string;
  q?: string;
}) {
  return useQuery({
    queryKey: ["content", filters],
    queryFn: () => api.get<{ items: ContentItem[] }>("/api/content", filters),
    select: (data) => data.items,
  });
}

export function useCreateContent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ContentInput) =>
      api.post<ContentItem>("/api/content", input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["content"] }),
  });
}

export function useUpdateContent(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<ContentInput>) =>
      api.patch<ContentItem>(`/api/content/${id}`, input),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["content"] }),
  });
}

export function useDeleteContent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/content/${id}`),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["content"] }),
  });
}
