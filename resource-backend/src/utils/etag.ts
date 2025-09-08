import { createHash } from "crypto";

export function computeETag(obj: unknown): string {
    const json = JSON.stringify(obj);
    const hash = createHash("sha256").update(json).digest("base64url");
    return `"${hash}"`;
}