/// <reference types="node" />
declare global {
    namespace Express {
        interface Locals {
            requestId?: string;
            startTimeMs?: number;
        }
    }
}