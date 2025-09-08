import { describe, it, expect, vi } from "vitest";
import { IdempotencyStore } from "../../src/http/middleware/idempotency";

describe("IdempotencyStore", () => {
    it("stores, retrieves, and expires entries by TTL", async () => {
        vi.useFakeTimers();
        const ttlMs = 2000;
        const store = new IdempotencyStore(ttlMs);

        const key = "POST:/example/widgets:abc123";
        expect(store.get(key)).toBeUndefined();

        store.set(key, { status: 201, headers: { Location: "/x" }, body: { ok: true }, createdAt: Date.now() });
        const v1 = store.get(key);
        expect(v1?.status).toBe(201);
        expect(v1?.headers.Location).toBe("/x");

        // advance past TTL
        vi.advanceTimersByTime(ttlMs + 1);
        expect(store.get(key)).toBeUndefined();

        vi.useRealTimers();
    });
});