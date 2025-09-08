/// <reference types="node" />
import type { VerifiedUser } from "./index";

declare global {
    namespace Express {
        interface Locals {
            requestId?: string;
            user?: VerifiedUser;
            startTimeMs?: number;
        }
    }
}
