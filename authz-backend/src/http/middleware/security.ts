import helmet from "helmet";
import type { Request, Response, NextFunction } from "express";

export const helmetMiddleware = helmet({
    contentSecurityPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true }
});

export function noStore(_req: Request, res: Response, next: NextFunction) {
    res.setHeader("Cache-Control", "no-store");
    next();
}