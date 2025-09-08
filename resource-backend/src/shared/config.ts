import { z } from "zod";

const EnvSchema = z.object({
    PORT: z.string().default("8080"),
    JSON_LIMIT_GLOBAL: z.string().default("1mb"),
    JSON_LIMIT_WRITE: z.string().default("200kb"),

    RL_LIST_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RL_LIST_MAX: z.coerce.number().int().positive().default(120),

    RL_CREATE_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RL_CREATE_MAX: z.coerce.number().int().positive().default(30),

    RL_READ_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RL_READ_MAX: z.coerce.number().int().positive().default(120),

    RL_WRITE_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RL_WRITE_MAX: z.coerce.number().int().positive().default(60),

    IDEMPOTENCY_TTL_MS: z.coerce.number().int().positive().default(10 * 60_000),

    REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(65_000),
    HEADERS_TIMEOUT_MS: z.coerce.number().int().positive().default(70_000)
});

export type AppConfig = z.infer<typeof EnvSchema>;
export const config: AppConfig = EnvSchema.parse(process.env);