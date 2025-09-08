import { z } from "zod";

export const AccessCheckSchema = z
    .object({
        action: z.string().min(1).max(100).transform((s) => s.trim()),
        resourceId: z.string().min(1).max(128).transform((s) => s.trim())
    })
    .strip();