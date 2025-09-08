import { describe, it, expect } from "vitest";
import { PaginationSchema, CreateWidgetSchema, UpdateWidgetSchema } from "../../src/validation/schemas";

describe("Validation schemas", () => {
  it("validates pagination and strips unknowns", () => {
    const result = PaginationSchema.safeParse({ page: "2", pageSize: "5", extra: 1 });
    expect(result.success).toBe(true);
    const data = (result as any).data;
    expect(data.page).toBe(2);
    expect(data.pageSize).toBe(5);
    expect(data.extra).toBeUndefined();
  });

  it("validates create widget with bounds and strips unknowns", () => {
    const result = CreateWidgetSchema.safeParse({ name: "  Test  ", description: "ok", tags: ["a", "b"], extra: 1 });
    expect(result.success).toBe(true);
    const data = (result as any).data;
    expect(data.name).toBe("Test");
    expect(data.extra).toBeUndefined();
  });

  it("rejects invalid tags and too long fields", () => {
    const longName = "a".repeat(201);
    const tooLongTag = "z".repeat(65);
    expect(CreateWidgetSchema.safeParse({ name: longName }).success).toBe(false);
    expect(CreateWidgetSchema.safeParse({ name: "ok", tags: [tooLongTag] }).success).toBe(false);
  });

  it("validates update widget with optional fields", () => {
    const result = UpdateWidgetSchema.safeParse({ description: " changed " });
    expect(result.success).toBe(true);
    expect((result as any).data.description).toBe("changed");
  });
});