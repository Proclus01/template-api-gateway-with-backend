import { describe, it, expect } from "vitest";
import { AuthorizationService } from "../../src/services/AuthorizationService";
import type { VerifiedUser } from "../../src/types";

describe("AuthorizationService", () => {
    const svc = new AuthorizationService();

    it("allows admin via wildcard", () => {
        const user: VerifiedUser = { uid: "u1", roles: ["admin"] };
        const res = svc.check(user, "widgets:delete");
        expect(res.allowed).toBe(true);
        expect(res.reasons).toEqual([]);
    });

    it("allows editor to read/write widgets but not unknown actions", () => {
        const user: VerifiedUser = { uid: "u2", roles: ["editor"] };
        expect(svc.check(user, "widgets:read").allowed).toBe(true);
        expect(svc.check(user, "widgets:write").allowed).toBe(true);
        const denied = svc.check(user, "projects:write");
        expect(denied.allowed).toBe(false);
        expect(denied.reasons[0]).toMatch(/Required permission "projects:write"/);
    });

    it("denies viewer for write", () => {
        const user: VerifiedUser = { uid: "u3", roles: ["viewer"] };
        const res = svc.check(user, "widgets:write");
        expect(res.allowed).toBe(false);
    });

    it("denies missing roles with a meaningful reason", () => {
        const user: VerifiedUser = { uid: "u4" };
        const res = svc.check(user, "widgets:read");
        expect(res.allowed).toBe(false);
        expect(res.reasons).toContain("No roles present on token");
    });

    it("denies unauthenticated user", () => {
        const res = svc.check(undefined, "widgets:read");
        expect(res.allowed).toBe(false);
        expect(res.reasons).toContain("Unauthenticated user");
    });
});