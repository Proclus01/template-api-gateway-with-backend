import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../../shared/errors";
import { logError } from "../../shared/logger";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
    const requestId = res.locals.requestId;
    if (err instanceof HttpError) {
        // Auth endpoints set no-store at route level; keeping generic handler focused.
        logError("Handled error", { requestId, status: err.status, code: err.code, message: err.message, path: req.path });
        return res.status(err.status).json({ error: err.code, message: err.message });
    }

    const message = err instanceof Error ? err.message : "Internal Server Error";
    logError("Unhandled error", { requestId, message, path: req.path });
    return res.status(500).json({ error: "INTERNAL", message: "Something went wrong" });
}