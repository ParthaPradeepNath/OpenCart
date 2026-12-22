import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/admin/services/api-client";

export type ChatAnswer = {
  answer: string;
  points: string[];
  source_screen: string;
  follow_up: string | null;
  messageId: string;
  window: { from: string; to: string };
  tokens: number;
};

export type SeoAnswer = {
  title: string;
  meta_description: string;
  copy: string;
};
export type FraudAnswer = {
  score: number;
  reasons: string[];
  action: "hold" | "review" | "release";
  orderNo: string;
  itemCount: number;
  customerAgeDays: number;
  ordersBefore: number;
};
export type AdsAnswer = {
  summary: string;
  advice: { channel: string; action: string; why: string }[];
  window: { from: string; to: string };
};

export function useAiStatus() {
  return useQuery({
    queryKey: ["ai", "status"],
    queryFn: () =>
      api.get<{ configured: boolean; model: string }>("/api/ai/status"),
  });
}

export function useAiUsage() {
  return useQuery({
    queryKey: ["ai", "usage"],
    queryFn: () =>
      api.get<{ messages: number; tokens: number; cap: number }>(
        "/api/ai/usage"
      ),
    refetchInterval: 60_000,
  });
}

export function useAsk() {
  return useMutation({
    mutationFn: (question: string) =>
      api.post<ChatAnswer>("/api/ai/chat", { question }),
  });
}

export function useSeo() {
  return useMutation({
    mutationFn: (input: {
      productId: string;
      tone: string;
      keywords: string[];
    }) => api.post<SeoAnswer>("/api/ai/seo", input),
  });
}

export function useFraud() {
  return useMutation({
    mutationFn: (orderId: string) =>
      api.post<FraudAnswer>("/api/ai/fraud", { orderId }),
  });
}

export function useAds() {
  return useMutation({
    mutationFn: (preset: string) =>
      api.post<AdsAnswer>("/api/ai/ads", { preset }),
  });
}

export function useAiFeedback() {
  return useMutation({
    mutationFn: (input: { messageId: string; feedback: "up" | "down" }) =>
      api.post("/api/ai/feedback", input),
  });
}
