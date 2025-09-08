import type { Request, Response, NextFunction } from "express";

export function setCorsHeaders(_req: Request, res: Response, next: NextFunction) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
}
export function preflight(allowedMethods: string[], allowedHeaders?: string[]) {
    const methods = allowedMethods.join(", ");
    const headers = (allowedHeaders ?? ["authorization", "content-type"]).join(", ");
    return (_req: Request, res: Response) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", methods);
        res.setHeader("Access-Control-Allow-Headers", headers);
        res.setHeader("Access-Control-Max-Age", "3600");
        res.status(204).end();
    };
}