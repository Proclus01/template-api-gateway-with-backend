import { z } from "zod";

const NAME_MAX = 200;
const DESC_MAX = 2000;
const TAGS_MAX = 50;
const TAG_MAX = 64;

export const PaginationSchema = z
    .object({
        page: z.preprocess((v) => (v === undefined ? 1 : Number(v)), z.number().int().min(1).max(1_000_000)).optional(),
        pageSize: z.preprocess((v) => (v === undefined ? 10 : Number(v)), z.number().int().min(1).max(100)).optional()
    })
    .strip();

export const CreateWidgetSchema = z
    .object({
        name: z.string().min(1).max(NAME_MAX).transform((s) => s.trim()),
        description: z.string().max(DESC_MAX).transform((s) => s.trim()).optional(),
        tags: z.array(z.string().min(1).max(TAG_MAX).transform((s) => s.trim())).max(TAGS_MAX).optional()
    })
    .strip();

export const UpdateWidgetSchema = z
    .object({
        name: z.string().min(1).max(NAME_MAX).transform((s) => s.trim()).optional(),
        description: z.string().max(DESC_MAX).transform((s) => s.trim()).optional(),
        tags: z.array(z.string().min(1).max(TAG_MAX).transform((s) => s.trim())).max(TAGS_MAX).optional()
    })
    .strip();