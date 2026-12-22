import { z } from "zod";

import { env } from "../env";

const MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
];
const MODEL = MODELS[0];
const endpoint = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiUnavailableError";
  }
}

type GenerateOptions = {
  system: string;
  prompt: string;
  maxOutputTokens?: number;
};

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  usageMetadata?: { totalTokenCount?: number };
  error?: { message?: string };
};

async function generate({
  system,
  prompt,
  maxOutputTokens = 900,
}: GenerateOptions): Promise<{ text: string; tokens: number }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key)
    throw new AiUnavailableError(
      "GEMINI_API_KEY is not configured on the server"
    );

  let lastError = "Gemini did not answer";

  for (const model of MODELS) {
    try {
      const response = await fetch(
        `${endpoint(model)}?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(30_000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      const payload = (await response.json()) as GeminiResponse;
      if (!response.ok) {
        lastError =
          payload.error?.message ?? `Gemini returned ${response.status}`;
        if (
          response.status === 503 ||
          response.status === 404 ||
          response.status === 429
        )
          continue;
        throw new AiUnavailableError(lastError);
      }

      const text =
        payload.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("") ?? "";
      if (!text.trim()) {
        lastError = "Gemini returned an empty answer";
        continue;
      }
      return { text, tokens: payload.usageMetadata?.totalTokenCount ?? 0 };
    } catch (error) {
      if (error instanceof AiUnavailableError) throw error;
      lastError =
        error instanceof Error ? error.message : "Gemini request failed";
    }
  }

  throw new AiUnavailableError(lastError);
}

function parseJson<T>(schema: z.ZodType<T>, text: string): T {
  const cleaned = text
    .replace(/^```(?:json)?/m, "")
    .replace(/```$/m, "")
    .trim();
  const candidates = [cleaned];
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start)
    candidates.push(cleaned.slice(start, end + 1));

  let raw: unknown;
  let parsedOk = false;
  for (const candidate of candidates) {
    try {
      raw = JSON.parse(candidate);
      parsedOk = true;
      break;
    } catch {
      // try the next candidate
    }
  }
  if (!parsedOk)
    throw new AiUnavailableError(
      "The model answered in prose instead of JSON. Try again."
    );
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AiUnavailableError(
      `The model's answer missed a field: ${parsed.error.issues[0]?.path.join(".") ?? "shape"}`
    );
  }
  return parsed.data;
}

const chatSchema = z.object({
  answer: z.string(),
  points: z.array(z.string()).max(5).default([]),
  source_screen: z.string().default("/"),
  follow_up: z.string().nullable().default(null),
});

const seoSchema = z.object({
  title: z.string(),
  meta_description: z.string(),
  copy: z.string(),
});

const fraudSchema = z.object({
  score: z.number().min(0).max(100),
  reasons: z.array(z.string()).max(6),
  action: z.enum(["hold", "review", "release"]),
});

const adsSchema = z.object({
  summary: z.string(),
  advice: z
    .array(
      z.object({ channel: z.string(), action: z.string(), why: z.string() })
    )
    .max(5),
});

const SALES_RULES = `You are the analytics assistant inside OpenCart's seller dashboard.
Answer only from the JSON data you are given. Never invent numbers. If the data cannot answer the question, say so in one sentence.
Reply as JSON: {"answer": string, "points": string[], "source_screen": string, "follow_up": string|null}.
Keep the answer under 90 words, points to at most 4 short bullets, and source_screen to one of "/", "/orders", "/products", "/customers", "/analytics", "/finances/reports".`;

export async function chat(question: string, data: unknown) {
  const { text, tokens } = await generate({
    system: SALES_RULES,
    prompt: `Question: ${question}\n\nStore data (JSON):\n${JSON.stringify(data).slice(0, 12000)}`,
  });
  return { result: parseJson(chatSchema, text), tokens };
}

export async function writeCopy(input: {
  name: string;
  category: string | null;
  description: string;
  tags: string[];
  priceCents: number;
  tone: string;
  keywords: string[];
}) {
  const { text, tokens } = await generate({
    system: `You write product copy for an e-commerce seller. No customer data is provided. Reply as JSON:
{"title": string (<=70 chars), "meta_description": string (<=160 chars), "copy": string (<=120 words, plain text, no markdown headings)}.`,
    prompt: `Product: ${input.name}
Category: ${input.category ?? "uncategorised"}
Current description: ${input.description || "(empty)"}
Tags: ${input.tags.join(", ") || "(none)"}
Price: ${(input.priceCents / 100).toFixed(2)} INR
Tone: ${input.tone}
Target keywords: ${input.keywords.join(", ") || "(none)"}`,
    maxOutputTokens: 700,
  });
  return { result: parseJson(seoSchema, text), tokens };
}

export async function scoreOrder(input: {
  orderNo: string;
  amountCents: number;
  itemCount: number;
  customerAgeDays: number;
  ordersBefore: number;
  paymentAttempts: number;
  countryMismatch: boolean;
  channel: string;
}) {
  const { text, tokens } = await generate({
    system: `You score e-commerce orders for fraud risk. Only order-level numbers are provided; there are no names, emails or card details.
Reply as JSON: {"score": number 0-100, "reasons": string[], "action": "hold"|"review"|"release"}.
Score above 65 when 2+ risk factors overlap. Reasons are short, specific, under 12 words each.`,
    prompt: `Order ${input.orderNo} on ${input.channel}: total $${(input.amountCents / 100).toFixed(2)}, ${input.itemCount} items, customer account ${input.customerAgeDays} days old with ${input.ordersBefore} previous orders, ${input.paymentAttempts} payment attempts, billing/shipping country match: ${!input.countryMismatch}.`,
    maxOutputTokens: 500,
  });
  return { result: parseJson(fraudSchema, text), tokens };
}

export async function readAds(input: { channels: unknown; totals: unknown }) {
  const { text, tokens } = await generate({
    system: `You advise where to spend ad budget for a small store. Use only the numbers given.
Reply as JSON: {"summary": string (<=60 words), "advice": [{"channel": string, "action": string, "why": string}]} with at most 4 advice items.`,
    prompt: `Channel performance:\n${JSON.stringify(input.channels)}\n\nPeriod totals:\n${JSON.stringify(input.totals)}`,
    maxOutputTokens: 600,
  });
  return { result: parseJson(adsSchema, text), tokens };
}

export const aiConfig = {
  model: MODEL,
  keyConfigured: Boolean(env.GEMINI_API_KEY),
};
