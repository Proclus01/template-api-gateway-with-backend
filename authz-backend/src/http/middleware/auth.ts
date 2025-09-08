import type { Request, Response, NextFunction } from "express";
import { TokenVerifier } from "../../services/TokenVerifier";
import { HttpError } from "../../shared/errors";

const verifier = new TokenVerifier();

export function verifyUser(checkRevoked: boolean) {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = await verifier.verifyFromRequest(req, checkRevoked);
            res.locals.user = user;
            next();
        } catch (err: any) {
            next(HttpError.unauthorized(err?.message ?? "Invalid token"));
        }
    };
}