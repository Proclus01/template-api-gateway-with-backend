import type { VerifiedUser } from "../types";

/** Simple RBAC: roles → permissions (action strings). "*" grants all. */
export class AuthorizationService {
    private readonly rolePermissions: Record<string, Set<string>> = {
        admin: new Set(["*"]),
        editor: new Set(["widgets:read", "widgets:write"]),
        viewer: new Set(["widgets:read"])
    };

    check(user: VerifiedUser | undefined, action: string) {
        const reasons: string[] = [];
        if (!user) return { allowed: false, reasons: ["Unauthenticated user"] };

        const roles = user.roles ?? [];
        if (roles.length === 0) return { allowed: false, reasons: ["No roles present on token"] };

        if (roles.some((r) => this.hasWildcard(r))) return { allowed: true, reasons };

        const allowed = roles.some((r) => this.hasPermission(r, action));
        if (!allowed) reasons.push(`Required permission "${action}" not granted by roles: ${roles.join(", ")}`);
        return { allowed, reasons };
    }

    private hasWildcard(role: string) {
        const perms = this.rolePermissions[role];
        return perms ? perms.has("*") : false;
    }
    private hasPermission(role: string, action: string) {
        const perms = this.rolePermissions[role];
        return perms ? perms.has(action) || perms.has("*") : false;
    }
}