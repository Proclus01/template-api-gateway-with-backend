import express from "express";
import { config } from "./shared/config";
import { logInfo, logWarn } from "./shared/logger";
import { helmetMiddleware, noStore } from "./http/middleware/security";
import { preflight, setCorsHeaders } from "./http/middleware/cors";
import { requestContext } from "./http/middleware/requestContext";
import { jsonParser } from "./http/middleware/parse";
import { verifyUser } from "./http/middleware/auth";
import { createIpRateLimiter, createUserRateLimiter } from "./http/middleware/rateLimit";
import { errorHandler } from "./http/middleware/errorHandler";
import { AccessCheckSchema } from "./validation/schemas";
import { AuthorizationService } from "./services/AuthorizationService";

const app = express();
app.set("trust proxy", true);
app.disable("x-powered-by");

// Security headers
app.use(helmetMiddleware);

// Global JSON limit; specific routes may use tighter limits
app.use(express.json({ limit: config.JSON_LIMIT_GLOBAL }));

// Request context (requestId, startTime)
app.use(requestContext);

// Health
app.get("/", (_req, res) => res.status(200).send("ok"));
app.get("/healthz", (_req, res) => res.status(200).json({ ok: true }));

// Services
const authz = new AuthorizationService();

/**
 * authenticationExample
 */
app.options("/example/authentication/verify-token", preflight(["POST"]));
const verifyLimiter = createIpRateLimiter(
    config.RL_VERIFY_WINDOW_MS,
    config.RL_VERIFY_MAX,
    "Too many token verifications from this IP. Please wait and retry."
);
app.post(
    "/example/authentication/verify-token",
    jsonParser(config.JSON_LIMIT_TIGHT),
    setCorsHeaders,
    verifyLimiter,
    verifyUser(true), // revocation check ON
    noStore,
    (req, res) => {
        const user = res.locals.user!;
        logInfo("Token verified", { requestId: res.locals.requestId, uid: user.uid, path: req.path });
        return res.status(200).json({ uid: user.uid, email: user.email, roles: user.roles ?? [] });
    }
);

/**
 * authorizationExample
 */
app.options("/example/authorization/check-access", preflight(["POST"]));
const checkLimiter = createUserRateLimiter(
    config.RL_CHECK_WINDOW_MS,
    config.RL_CHECK_MAX,
    "Too many authorization checks. Please slow down."
);
app.post(
    "/example/authorization/check-access",
    jsonParser(config.JSON_LIMIT_TIGHT),
    setCorsHeaders,
    verifyUser(true), // revocation check ON
    checkLimiter,
    noStore,
    (req, res, next) => {
        const parse = AccessCheckSchema.safeParse(req.body);
        if (!parse.success) {
            return res.status(400).json({ error: "BAD_REQUEST", message: parse.error.flatten() });
        }
        const { action, resourceId } = parse.data;
        const user = res.locals.user!;
        const decision = authz.check(user, action);

        logInfo("Authorization check", {
            requestId: res.locals.requestId,
            uid: user.uid,
            action,
            resourceId,
            allowed: decision.allowed
        });

        if (!decision.allowed) return res.status(403).json({ allowed: false, reasons: decision.reasons, subject: { uid: user.uid, roles: user.roles ?? [] } });
        return res.status(200).json({ allowed: true, reasons: [], subject: { uid: user.uid, roles: user.roles ?? [] } });
    }
);

// Error handler last
app.use(errorHandler);

// Start server + timeouts
const server = app.listen(Number(config.PORT), "0.0.0.0", () => {
    logInfo("authz-backend listening", { port: config.PORT });
});
server.requestTimeout = config.REQUEST_TIMEOUT_MS;
server.headersTimeout = config.HEADERS_TIMEOUT_MS;