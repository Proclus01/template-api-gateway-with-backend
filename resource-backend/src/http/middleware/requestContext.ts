import { randomUUID } from "crypto";
import type { Request, Response, NextFunction } from "express";

export function requestContext(req: Request, res: Response, next: NextFunction) {
    const incoming = req.header("x-request-id");
    const id = incoming && incoming.trim().length > 0 ? incoming.trim() : randomUUID();
    res.locals.requestId = id;
    res.locals.startTimeMs = Date.now();
    res.setHeader("X-Request-Id", id);
    next();
}