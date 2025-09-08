import rateLimit, { RateLimitRequestHandler } from "express-rate-limit";
import type { Request, Response } from "express";

export function createIpRateLimiter(
    windowMs: number,
    limit: number,
    message: string
): RateLimitRequestHandler {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req: Request) => {
            const xfwd = req.headers['x-forwarded-for'];
            const fromHeader = Array.isArray(xfwd)
                ? xfwd[0]
                : xfwd?.split(',')[0]?.trim();

            return req.ip || fromHeader || req.socket?.remoteAddress || 'unknown';
        },
        handler: (_req: Request, res: Response) => {
            const retryAfterSec = Math.ceil(windowMs / 1000);
            res.setHeader("Retry-After", String(retryAfterSec));
            res.status(429).json({ error: "Too Many Requests", message });
        }
    });
}