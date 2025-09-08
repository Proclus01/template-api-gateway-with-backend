import express, { Request, Response } from "express";
import { config } from "./shared/config";
import { logInfo } from "./shared/logger";
import { helmetMiddleware } from "./http/middleware/security";
import { requestContext } from "./http/middleware/requestContext";
import { preflight, setCorsHeaders } from "./http/middleware/cors";
import { createIpRateLimiter } from "./http/middleware/rateLimit";
import { errorHandler } from "./http/middleware/errorHandler";
import { InMemoryWidgetRepository } from "./repositories/WidgetRepository";
import { PaginationSchema, CreateWidgetSchema, UpdateWidgetSchema } from "./validation/schemas";
import { externalBaseUrl } from "./utils/url";
import { computeETag } from "./utils/etag";
import type { Paginated, Widget } from "./types";
import { IdempotencyStore, idempotencyMiddleware } from "./http/middleware/idempotency";

const app = express();
app.set("trust proxy", true);
app.disable("x-powered-by");
app.use(helmetMiddleware);

// Global parser; tighten on write routes
app.use(express.json({ limit: config.JSON_LIMIT_GLOBAL }));

// Request context
app.use(requestContext);

const repo = new InMemoryWidgetRepository();
const idempotencyStore = new IdempotencyStore(config.IDEMPOTENCY_TTL_MS);

// Health
app.get("/", (_req, res) => res.status(200).send("ok"));
app.get("/healthz", (_req, res) => res.status(200).json({ ok: true }));

/**
 * RESTexample
 */
app.options("/example/widgets", preflight(["GET", "POST"]));

const listLimiter = createIpRateLimiter(config.RL_LIST_WINDOW_MS, config.RL_LIST_MAX, "Too many list requests.");
const createLimiter = createIpRateLimiter(config.RL_CREATE_WINDOW_MS, config.RL_CREATE_MAX, "Too many create requests.");

app.get("/example/widgets", setCorsHeaders, listLimiter, (req: Request, res: Response) => {
    const parse = PaginationSchema.safeParse(req.query);
    if (!parse.success) return res.status(400).json({ error: "BAD_REQUEST", message: parse.error.flatten() });

    const page = Number(parse.data.page ?? 1);
    const pageSize = Number(parse.data.pageSize ?? 10);

    const { total, items } = repo.list(page, pageSize);
    const payload: Paginated<Widget> = { page, pageSize, total, items };

    const etag = computeETag(payload);
    const ifNoneMatch = req.header("if-none-match");
    if (ifNoneMatch && ifNoneMatch === etag) return res.status(304).end();

    res.setHeader("ETag", etag);
    return res.status(200).json(payload);
});

app.post(
    "/example/widgets",
    setCorsHeaders,
    createLimiter,
    express.json({ limit: config.JSON_LIMIT_WRITE }),
    idempotencyMiddleware(idempotencyStore),
    (req: Request, res: Response) => {
        const parse = CreateWidgetSchema.safeParse(req.body);
        if (!parse.success) return res.status(400).json({ error: "BAD_REQUEST", message: parse.error.flatten() });

        const created = repo.create(parse.data);
        const base = externalBaseUrl(req);
        const location = `${base}/example/widgets/${created.id}`;
        res.setHeader("Location", location);

        logInfo("Widget created", { requestId: res.locals.requestId, id: created.id, name: created.name });
        return res.status(201).json(created);
    }
);

app.options("/example/widgets/:id", preflight(["GET", "PATCH", "DELETE"]));
const readLimiter = createIpRateLimiter(config.RL_READ_WINDOW_MS, config.RL_READ_MAX, "Too many read requests.");
const writeLimiter = createIpRateLimiter(config.RL_WRITE_WINDOW_MS, config.RL_WRITE_MAX, "Too many write requests.");

app.get("/example/widgets/:id", setCorsHeaders, readLimiter, (req: Request, res: Response) => {
    const id = String(req.params.id || "");
    const item = repo.get(id);
    if (!item) return res.status(404).json({ error: "NOT_FOUND", message: "Widget not found" });

    const etag = computeETag(item);
    const ifNoneMatch = req.header("if-none-match");
    if (ifNoneMatch && ifNoneMatch === etag) return res.status(304).end();

    res.setHeader("ETag", etag);
    return res.status(200).json(item);
});

app.patch(
    "/example/widgets/:id",
    setCorsHeaders,
    writeLimiter,
    express.json({ limit: config.JSON_LIMIT_WRITE }),
    (req: Request, res: Response) => {
        const id = String(req.params.id || "");
        const parse = UpdateWidgetSchema.safeParse(req.body);
        if (!parse.success) return res.status(400).json({ error: "BAD_REQUEST", message: parse.error.flatten() });

        const updated = repo.update(id, parse.data);
        if (!updated) return res.status(404).json({ error: "NOT_FOUND", message: "Widget not found" });

        logInfo("Widget updated", { requestId: res.locals.requestId, id });
        return res.status(200).json(updated);
    }
);

app.delete("/example/widgets/:id", setCorsHeaders, writeLimiter, (req: Request, res: Response) => {
    const id = String(req.params.id || "");
    const ok = repo.delete(id);
    if (!ok) return res.status(404).json({ error: "NOT_FOUND", message: "Widget not found" });

    logInfo("Widget deleted", { requestId: res.locals.requestId, id });
    return res.status(200).json({ success: true });
});

// Error handler
app.use(errorHandler);

// Start + timeouts
const server = app.listen(Number(config.PORT), "0.0.0.0", () => {
    logInfo("resource-backend listening", { port: config.PORT });
});
server.requestTimeout = config.REQUEST_TIMEOUT_MS;
server.headersTimeout = config.HEADERS_TIMEOUT_MS;