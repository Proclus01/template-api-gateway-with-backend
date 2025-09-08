import type { Request, Response, NextFunction } from "express";

type StoredResponse = {
    status: number;
    headers: Record<string, string>;
    body: unknown;
    createdAt: number;
};

export class IdempotencyStore {
    private map = new Map<string, StoredResponse>();
    private ttlMs: number;
    constructor(ttlMs: number) { this.ttlMs = ttlMs; }

    get(key: string) {
        const item = this.map.get(key);
        if (!item) return undefined;
        if (Date.now() - item.createdAt > this.ttlMs) { this.map.delete(key); return undefined; }
        return item;
    }
    set(key: string, value: StoredResponse) {
        this.map.set(key, value);
        setTimeout(() => this.map.delete(key), this.ttlMs).unref?.();
    }
}

export function idempotencyMiddleware(store: IdempotencyStore) {
    return (req: Request, res: Response, next: NextFunction) => {
        const key = req.header("Idempotency-Key");
        if (!key) return next();

        const scopeKey = `${req.method}:${req.originalUrl}:${key}`;
        const cached = store.get(scopeKey);
        if (cached) {
            for (const [h, v] of Object.entries(cached.headers)) res.setHeader(h, v);
            return res.status(cached.status).json(cached.body);
        }

        // Capture res.json/res.status to save the first successful response
        const originalStatus = res.status.bind(res);
        const originalJson = res.json.bind(res);

        let statusToStore = 0;
        res.status = (code: number) => {
            statusToStore = code;
            return originalStatus(code);
        };

        res.json = (body: any) => {
            // Only cache successful creation responses (201) for idempotency
            if (statusToStore === 201) {
                const headers: Record<string, string> = {};
                const location = res.getHeader("Location");
                if (typeof location === "string") headers["Location"] = location;
                store.set(scopeKey, { status: statusToStore, headers, body, createdAt: Date.now() });
            }
            return originalJson(body);
        };

        next();
    };
}