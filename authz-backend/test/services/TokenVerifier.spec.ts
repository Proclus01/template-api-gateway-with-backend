import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock firebase-admin before importing TokenVerifier
vi.mock("firebase-admin", () => {
    const verifyIdToken = vi.fn(async (token: string, checkRevoked?: boolean) => {
        if (token === "good") {
            return { uid: "user-123", email: "u@example.com", roles: ["viewer"] };
        }
        throw new Error("invalid token");
    });

    return {
        default: {
            apps: [],
            initializeApp: vi.fn(),
            auth: () => ({ verifyIdToken })
        }
    };
});

import admin from "firebase-admin";
import { TokenVerifier } from "../../src/services/TokenVerifier";
import type { Request } from "express";

describe("TokenVerifier", () => {
    const verifier = new TokenVerifier();

    beforeEach(() => {
        // reset mock call counts
        (admin as any).auth().verifyIdToken.mockClear();
    });

    function makeReq(authHeader?: string): Request {
        return {
            header: (name: string) => {
                if (name.toLowerCase() === "authorization") return authHeader ?? undefined;
                return undefined as any;
            }
        } as unknown as Request;
    }

    it("verifies valid token and returns minimal user (checkRevoked = true)", async () => {
        const req = makeReq("Bearer good");
        const user = await verifier.verifyFromRequest(req, true);
        expect(user).toEqual({ uid: "user-123", email: "u@example.com", roles: ["viewer"] });
        expect((admin as any).auth().verifyIdToken).toHaveBeenCalledWith("good", true);
    });

    it("fails when Authorization header is missing", async () => {
        const req = makeReq(undefined);
        await expect(verifier.verifyFromRequest(req, true)).rejects.toThrow(/Missing or malformed Authorization/);
    });

    it("fails when token is invalid", async () => {
        const req = makeReq("Bearer bad");
        await expect(verifier.verifyFromRequest(req, false)).rejects.toThrow(/invalid token/);
        expect((admin as any).auth().verifyIdToken).toHaveBeenCalledWith("bad", false);
    });
});