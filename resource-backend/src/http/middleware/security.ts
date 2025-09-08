import helmet from "helmet";
export const helmetMiddleware = helmet({
    contentSecurityPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true }
});