import { z } from "zod";

export const contentSchema = z.object({
  kind: z.enum(["page", "post"]).default("page"),
  title: z.string().trim().min(1, "Title is required").max(160),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(160)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Lowercase letters, numbers and dashes"
    ),
  excerpt: z.string().trim().max(320).default(""),
  body: z.string().max(40_000).default(""),
  status: z.enum(["draft", "published"]).default("draft"),
});
