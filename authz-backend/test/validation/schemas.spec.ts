import { describe, it, expect } from "vitest";
import { AccessCheckSchema } from "../../src/validation/schemas";

describe("AccessCheckSchema", () => {
    it("accepts a valid payload and strips unknown fields", () => {
        const input = { action: "widgets:read", resourceId: "abc", extra: "drop-me" };
        const result = AccessCheckSchema.safeParse(input);
        expect(result.success).toBe(true);
        // // @ts-expect-error extra is stripped
        expect((result as any).data.extra).toBeUndefined();
        expect(result.success && result.data.action).toBe("widgets:read");
    });

    it("rejects empty or overly long fields", () => {
        const invalid1 = { action: "", resourceId: "x" };
        expect(AccessCheckSchema.safeParse(invalid1).success).toBe(false);

        const longStr = "a".repeat(129);
        const invalid2 = { action: "widgets:read", resourceId: longStr };
        expect(AccessCheckSchema.safeParse(invalid2).success).toBe(false);
    });
});