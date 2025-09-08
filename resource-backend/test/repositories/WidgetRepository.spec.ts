import { describe, it, expect } from "vitest";
import { InMemoryWidgetRepository } from "../../src/repositories/WidgetRepository";

describe("InMemoryWidgetRepository", () => {
    it("creates, gets, lists, updates, and deletes widgets", () => {
        const repo = new InMemoryWidgetRepository();

        const w1 = repo.create({ name: "A", description: "d1", tags: ["x"] });
        const w2 = repo.create({ name: "B" });

        // get
        expect(repo.get(w1.id)?.name).toBe("A");

        // list (sorted by createdAt)
        const list = repo.list(1, 10);
        expect(list.total).toBe(2);
        expect(list.items.map((w) => w.id)).toEqual([w1.id, w2.id]);

        // update
        const beforeUpdate = repo.get(w1.id)!;
        const updated = repo.update(w1.id, { description: "changed", tags: ["x", "y"] })!;
        expect(updated.description).toBe("changed");
        expect(updated.updatedAt).toBeGreaterThanOrEqual(beforeUpdate.updatedAt);

        // delete
        expect(repo.delete(w2.id)).toBe(true);
        expect(repo.get(w2.id)).toBeUndefined();
    });
});