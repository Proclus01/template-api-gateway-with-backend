import type { Request } from "express";
export function externalBaseUrl(req: Request): string {
    const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
    const host = (req.headers["x-forwarded-host"] as string) || req.get("host") || "";
    return `${proto}://${host}`;
}