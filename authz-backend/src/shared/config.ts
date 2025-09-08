import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.string().default("8080"),
  JSON_LIMIT_GLOBAL: z.string().default("1mb"),
  JSON_LIMIT_TIGHT: z.string().default("100kb"),

  RL_VERIFY_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RL_VERIFY_MAX: z.coerce.number().int().positive().default(30),

  RL_CHECK_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RL_CHECK_MAX: z.coerce.number().int().positive().default(120),

  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(65_000),
  HEADERS_TIMEOUT_MS: z.coerce.number().int().positive().default(70_000)
});

export type AppConfig = z.infer<typeof EnvSchema>;

export const config: AppConfig = EnvSchema.parse(process.env);