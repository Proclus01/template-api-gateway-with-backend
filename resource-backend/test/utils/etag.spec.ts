import { describe, it, expect } from "vitest";
import { computeETag } from "../../src/utils/etag";

describe("computeETag", () => {
    it("produces stable ETag for same object and different for changes", () => {
        const obj1 = { a: 1, b: [2, 3] };
        const obj2 = { a: 1, b: [2, 3] };
        const obj3 = { a: 1, b: [2, 4] };

        const e1 = computeETag(obj1);
        const e2 = computeETag(obj2);
        const e3 = computeETag(obj3);

        expect(e1).toBe(e2);
        expect(e1).not.toBe(e3);
        expect(e1.startsWith('"') && e1.endsWith('"')).toBe(true);
    });
});