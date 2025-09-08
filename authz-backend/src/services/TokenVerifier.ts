import admin from "firebase-admin";
import { Request } from "express";
import type { VerifiedUser } from "../types";

export class TokenVerifier {
    constructor() {
        if (admin.apps.length === 0) {
            admin.initializeApp();
        }
    }

    private extractBearerToken(req: Request): string | null {
        const header = req.header("authorization") || req.header("Authorization");
        if (!header) return null;
        const [scheme, value] = header.split(" ");
        if (!scheme || !value || scheme.toLowerCase() !== "bearer") return null;
        return value.trim();
    }

    async verifyFromRequest(req: Request, checkRevoked = false): Promise<VerifiedUser> {
        const token = this.extractBearerToken(req);
        if (!token) throw new Error("Missing or malformed Authorization header");

        const decoded = await admin.auth().verifyIdToken(token, checkRevoked);
        const roles = Array.isArray((decoded as any).roles) ? ((decoded as any).roles as string[]) : undefined;

        return { uid: decoded.uid, email: decoded.email, roles };
    }
}