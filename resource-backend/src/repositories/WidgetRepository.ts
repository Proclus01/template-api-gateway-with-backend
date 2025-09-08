import { randomUUID } from "crypto";
import type { Widget } from "../types";

export interface IWidgetRepository {
    list(page: number, pageSize: number): { total: number; items: Widget[] };
    get(id: string): Widget | undefined;
    create(input: { name: string; description?: string; tags?: string[] }): Widget;
    update(id: string, patch: Partial<Widget>): Widget | undefined;
    delete(id: string): boolean;
}

export class InMemoryWidgetRepository implements IWidgetRepository {
    private readonly items = new Map<string, Widget>();

    list(page: number, pageSize: number) {
        const all = Array.from(this.items.values()).sort((a, b) => a.createdAt - b.createdAt);
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        return { total: all.length, items: all.slice(start, end) };
    }
    get(id: string) { return this.items.get(id); }
    create(input: { name: string; description?: string; tags?: string[] }) {
        const now = Date.now();
        const w: Widget = { id: randomUUID(), name: input.name, description: input.description, tags: input.tags ?? [], createdAt: now, updatedAt: now };
        this.items.set(w.id, w);
        return w;
    }
    update(id: string, patch: Partial<Widget>) {
        const existing = this.items.get(id);
        if (!existing) return undefined;
        const updated: Widget = {
            ...existing,
            ...("name" in patch ? { name: patch.name! } : {}),
            ...("description" in patch ? { description: patch.description } : {}),
            ...("tags" in patch ? { tags: patch.tags } : {}),
            updatedAt: Date.now()
        };
        this.items.set(id, updated);
        return updated;
    }
    delete(id: string) { return this.items.delete(id); }
}