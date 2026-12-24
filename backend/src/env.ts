import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),
  ADMIN_ORIGIN: z.string().url().default("http://localhost:5173"),
  PORT: z.coerce.number().int().default(4000),
  HOST: z.string().default("127.0.0.1"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  SEED_ADMIN_EMAIL: z.string().email().default("admin@opencart.dev"),
  SEED_ADMIN_PASSWORD: z.string().min(8).default("opencart1234"),
  SEED_BUYER_EMAIL: z.string().email().default("buyer@opencart.dev"),
  SEED_BUYER_PASSWORD: z.string().min(8).default("buyer1234"),
  GEMINI_API_KEY: z.string().optional(),
  MEDIA_ORIGIN: z.string().optional(),
  MEDIA_PUBLIC_ORIGIN: z.string().optional(),
  MEDIA_SOURCE_ORIGIN: z.string().optional(),
  MEDIA_DIR: z.string().default(".media"),
  MEDIA_S3_ENDPOINT: z.string().url().optional(),
  MEDIA_S3_REGION: z.string().default("auto"),
  MEDIA_S3_BUCKET: z.string().optional(),
  MEDIA_S3_ACCESS_KEY_ID: z.string().optional(),
  MEDIA_S3_SECRET_ACCESS_KEY: z.string().optional(),
  SMTP_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_SECURE: z.enum(["true", "false"]).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("OpenCart Store <hello@opencart.dev>"),
  MAIL_REPLY_TO: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(
      `Invalid environment:\n${issues}\n\nCopy .env.example to .env.local in services/api.`
    );
  }
  return parsed.data;
}

export const env = load();
