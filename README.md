# Google API Gateway + Cloud Run (Node 22 + TypeScript) Reference Template

### Purpose
- A production-ready baseline for placing Google API Gateway in front of two Cloud Run backends written in TypeScript (Node 22+).
- Demonstrates explicit CORS handling, application-managed authentication/authorization, robust validation, per-instance rate limiting, and secure runtime defaults.
- Intended as a clear template to copy, adapt, and extend.

### Key design decisions and why
- Application-managed end-user auth: API Gateway forwards the client’s Authorization header unchanged so the backend can verify end-user tokens (e.g., Firebase ID tokens), check revocation, and apply RBAC near the business logic.
- Explicit CORS, explicit OPTIONS: Every path has a preflight endpoint returning 204 with lower-case allow-headers; Access-Control-Max-Age is 3600 to cache preflights. This resolves cross-browser quirks and reduces latency.
- Defense-in-depth at the app layer: Per-instance rate limiting, tight request size limits, strict schema validation, minimal auth responses, security headers, structured logging, distroless non-root containers, and server timeouts.

### What’s inside
- OpenAPI 2.0 spec for API Gateway:
  - Explicit OPTIONS, anchors for DRY x-google-backend, path_translation: APPEND_PATH_TO_ADDRESS, disable_auth: true.
- Two Cloud Run services:
  - authz-backend: authenticationExample and authorizationExample.
  - resource-backend: RESTexample (widgets CRUD).
- Terraform to provision API Gateway from gateway-openapi.yaml.
- Vitest unit tests for services, middleware, schemas, repositories, and utilities.

## ASCII file map (what everything does and why)
```
├─ gateway-openapi.yaml
│  - API Gateway configuration (OpenAPI 2.0).
│  - Explicit OPTIONS per route; 204 responses; lower-case allow-headers; 1-hour preflight cache.
│  - Anchors (&authz_backend, &resource_backend) to de-duplicate backend configs.
│  - disable_auth: true forwards the client’s Authorization header to backends unchanged.
│  - Example endpoints:
│    • /example/authentication/verify-token (POST; minimal payload; no-store)
│    • /example/authorization/check-access (POST; RBAC decision; no-store)
│    • /example/widgets (GET, POST) and /example/widgets/{id} (GET, PATCH, DELETE)
│
├─ terraform/
│  ├─ versions.tf           - Terraform/core provider version pins.
│  ├─ providers.tf          - google + google-beta providers (API Gateway is under google-beta).
│  ├─ variables.tf          - Project, region, IDs, OpenAPI path, toggles for service enablement.
│  ├─ main.tf               - google_api_gateway_api, *_api_config (reads gateway-openapi.yaml), and gateway.
│  └─ outputs.tf            - Default hostname and base URL outputs, active config name.
│
├─ authz-backend/
│  ├─ package.json          - Node 22+; express, express-rate-limit, firebase-admin, helmet, zod; vitest.
│  ├─ tsconfig.json         - Strict TS; includes .d.ts augmentation files.
│  ├─ vitest.config.ts      - Test runner config.
│  ├─ Dockerfile            - Multi-stage; distroless nodejs22 runtime; non-root.
│  └─ src/
│     ├─ server.ts          - Entrypoint; trust proxy; helmet; global JSON limit; requestId; routes; timeouts.
│     ├─ types/
│     │  ├─ index.ts        - App domain types (VerifiedUser, AccessCheck*).
│     │  └─ express.d.ts    - Express.Locals augmentation (requestId, user, startTime); includes `export {}`.
│     ├─ services/
│     │  ├─ TokenVerifier.ts       - Extracts Bearer token; firebase-admin verifyIdToken(token, checkRevoked).
│     │  └─ AuthorizationService.ts- Simple RBAC mapping roles → permissions.
│     ├─ http/
│     │  └─ middleware/
│     │     ├─ cors.ts       - setCorsHeaders + preflight (204, lower-case headers).
│     │     ├─ rateLimit.ts  - Uses express-rate-limit v7 with `limit` (not `max`); user/IP limiters return 429 + Retry-After.
│     │     ├─ security.ts   - helmet and noStore (Cache-Control: no-store).
│     │     ├─ requestContext.ts - X-Request-Id and timing.
│     │     ├─ auth.ts       - verifyUser(checkRevoked) middleware.
│     │     └─ errorHandler.ts - Centralized error-to-HTTP mapping with structured logs.
│     ├─ validation/
│     │  └─ schemas.ts      - zod schema for AccessCheck (bounds; strip unknown).
│     └─ shared/
│        ├─ config.ts       - zod-validated env config (limits, timeouts, RL thresholds).
│        ├─ logger.ts       - Structured JSON logs compatible with Cloud Logging.
│        └─ errors.ts       - HttpError helpers (400/401/403/404).
│
│  └─ test/
│     ├─ services/
│     │  ├─ AuthorizationService.spec.ts  - RBAC decisions.
│     │  └─ TokenVerifier.spec.ts         - Token verify (firebase-admin mocked), revocation flag propagation.
│     └─ validation/
│        └─ schemas.spec.ts               - zod parsing/stripping/bounds.
│
└─ resource-backend/
   ├─ package.json          - Node 22+; express, express-rate-limit, helmet, zod; vitest.
   ├─ tsconfig.json         - Strict TS; includes .d.ts augmentation files.
   ├─ vitest.config.ts      - Test runner config.
   ├─ Dockerfile            - Multi-stage; distroless nodejs22 runtime; non-root.
   └─ src/
      ├─ server.ts          - RESTexample (widgets) with ETag on GET, Location on 201, Idempotency-Key support, RL, timeouts.
      ├─ repositories/
      │  └─ WidgetRepository.ts          - In-memory repository; replace with DB as needed.
      ├─ http/
      │  └─ middleware/
      │     ├─ cors.ts       - setCorsHeaders + preflight.
      │     ├─ rateLimit.ts  - Per-IP limiter (express-rate-limit v7 with `limit`).
      │     ├─ security.ts   - helmet config for JSON APIs.
      │     └─ idempotency.ts- In-memory idempotency store/middleware with TTL for POST creates.
      ├─ validation/
      │  └─ schemas.ts       - zod schemas with explicit bounds; strips unknown.
      ├─ utils/
      │  ├─ url.ts           - Builds external base URL from X-Forwarded-* for Location header.
      │  └─ etag.ts          - Strong SHA-256-based ETag helper.
      └─ shared/
         ├─ config.ts        - zod-validated env config (limits, idempotency TTL, timeouts).
         ├─ logger.ts        - Structured logging.
         └─ errors.ts        - HttpError helpers.
   └─ test/
      ├─ repositories/  └─ WidgetRepository.spec.ts    - CRUD behavior and timestamps.
      ├─ middleware/    └─ idempotency.spec.ts         - TTL expiry (fake timers).
      ├─ utils/         └─ etag.spec.ts                - ETag stability.
      └─ validation/    └─ schemas.spec.ts             - zod parsing/stripping/bounds.
```

## Why forward Authorization unchanged (disable_auth: true)?
- We perform end-user authentication/authorization (verify Firebase ID tokens, check revocation, enforce RBAC) inside the backends. Forwarding Authorization unchanged keeps the client JWT intact for the app to verify and audit.
- Trade-off: Cloud Run is typically reachable directly; we mitigate with:
  - Strict app-layer auth and revocation checks on sensitive endpoints.
  - Per-instance rate limiting + Retry-After.
  - Tight body limits and strict schema validation.
  - Minimal auth response payloads and Cache-Control: no-store.
  - Security headers (helmet) and non-root, distroless containers.

## Prerequisites
- Node.js 22+ locally.
- gcloud CLI and a Google Cloud project with:
  - Cloud Run API enabled.
  - API Gateway API enabled.
  - Optional: Firebase project (for ID tokens) and a service account with Firebase Auth admin permissions for revocation checks.

## Configuration (environment variables)
- authz-backend (defaults shown):
  - PORT=8080
  - JSON_LIMIT_GLOBAL=1mb
  - JSON_LIMIT_TIGHT=100kb
  - RL_VERIFY_WINDOW_MS=60000
  - RL_VERIFY_MAX=30
  - RL_CHECK_WINDOW_MS=60000
  - RL_CHECK_MAX=120
  - REQUEST_TIMEOUT_MS=65000
  - HEADERS_TIMEOUT_MS=70000
- resource-backend (defaults shown):
  - PORT=8080
  - JSON_LIMIT_GLOBAL=1mb
  - JSON_LIMIT_WRITE=200kb
  - RL_LIST_WINDOW_MS=60000 / RL_LIST_MAX=120
  - RL_CREATE_WINDOW_MS=60000 / RL_CREATE_MAX=30
  - RL_READ_WINDOW_MS=60000 / RL_READ_MAX=120
  - RL_WRITE_WINDOW_MS=60000 / RL_WRITE_MAX=60
  - IDEMPOTENCY_TTL_MS=600000
  - REQUEST_TIMEOUT_MS=65000
  - HEADERS_TIMEOUT_MS=70000

## Local development
- For revocation checks locally, set GOOGLE_APPLICATION_CREDENTIALS to a service account with Firebase Auth admin permissions.
- Start services:
  - authz-backend: npm ci && npm run dev
  - resource-backend: npm ci && npm run dev

## Deploy backends to Cloud Run
- In each backend directory:
  - npm ci
  - npm run build
  - gcloud run deploy <service-name> --source . --region <REGION> --allow-unauthenticated --project <PROJECT_ID>
- Runtime notes:
  - Distroless Node 22 runs as non-root.
  - Prefer read-only filesystem if your app doesn’t write to disk.
  - Tune min/max instances and concurrency for your workload.

## Provision API Gateway with Terraform
- Update terraform/variables.tf as needed (project_id, region, ids).
- By default, it reads gateway-openapi.yaml at the repository root.
- Run:
  - cd terraform
  - terraform init
  - terraform plan -var "project_id=YOUR_PROJECT_ID" -var "region=us-central1"
  - terraform apply -var "project_id=YOUR_PROJECT_ID" -var "region=us-central1"
- Outputs:
  - gateway_default_hostname (e.g., example-gateway-xyz.uc.gateway.dev)
  - gateway_base_url (https://<hostname>)
  - api_config_name (resource name of active config)
- Zero-downtime updates:
  - Bump var.api_config_id (e.g., v2, v3) when you change gateway-openapi.yaml.
  - The config uses create_before_destroy to avoid downtime.

## Testing via curl (examples)
- Preflights:
  - curl -i -X OPTIONS "https://<gateway-host>/example/authentication/verify-token"
- Verify token (revocation-checked):
  - curl -s -X POST "https://<gateway-host>/example/authentication/verify-token" \
    -H "Authorization: Bearer <FIREBASE_ID_TOKEN>"
- Authorization (RBAC):
  - curl -s -X POST "https://<gateway-host>/example/authorization/check-access" \
    -H "Authorization: Bearer <FIREBASE_ID_TOKEN>" \
    -H "Content-Type: application/json" \
    -d '{"action":"widgets:write","resourceId":"abc"}'
- CRUD:
  - curl -s "https://<gateway-host>/example/widgets"
  - curl -i -s -X POST "https://<gateway-host>/example/widgets" \
    -H "Content-Type: application/json" \
    -H "Idempotency-Key: my-key-1" \
    -d '{"name":"Sample","tags":["demo"]}'   # Observe 201 + Location header

## CORS behavior (explicit and portable)
- Each route has an OPTIONS operation returning:
  - 204 No Content
  - Access-Control-Allow-Origin: *
  - Access-Control-Allow-Methods: ...
  - Access-Control-Allow-Headers: authorization, content-type (lower-case for Safari/Firefox)
  - Access-Control-Max-Age: 3600 (cacheable preflight)
- API Gateway adds Access-Control-Allow-Origin: * to proxied responses; backends also set it for local/dev parity.

## Per-instance rate limiting (express-rate-limit v7)
- We use the limit option (not max) and return a standard 429 with Retry-After.
- Keys:
  - auth verify-token: per-IP
  - authZ check-access: per-user (falls back to IP)
  - RESTexample: per-IP per route class (list/read/write)
- Limits are per-instance and in-memory; effective capacity scales with the number of Cloud Run instances.

## Validation semantics (zod)
- Strict schemas with explicit bounds; unknown fields are stripped.
- Pagination: page ≥ 1; pageSize 1–100.
- Create/Update Widget: name ≤ 200; description ≤ 2000; ≤ 50 tags; each tag ≤ 64.

## Security posture (implemented)
- App-managed auth using the client’s Authorization header (unchanged by the gateway).
- Revocation checks on sensitive endpoints (verifyIdToken(token, true)).
- Minimal auth response payload; Cache-Control: no-store on auth responses.
- Helmet security headers (HSTS, nosniff). CSP disabled for JSON APIs.
- Structured logging with requestId; Authorization header is never logged.
- Distroless Node 22 runtime; non-root; request/header timeouts to reduce slowloris.
- REST niceties: ETag on GET; Location header and optional Idempotency-Key on POST.

## Unit tests (Vitest)
- Run in each backend:
  - npm ci
  - npm run test
  - npm run coverage
- Coverage includes:
  - authz-backend: RBAC, token verification (firebase-admin mocked), schema validation.
  - resource-backend: repository CRUD, idempotency TTL (fake timers), ETag stability, schema validation.

## Troubleshooting
- 401 Unauthorized: Check Authorization header (“Bearer <token>”) and service account permissions for revocation checks.
- 403 Forbidden: Token valid but RBAC denied; inspect roles and AuthorizationService mapping.
- 429 Too Many Requests: You exceeded per-instance limits; tune env vars or scale instances.
- CORS preflight issues: Ensure every OPTIONS has x-google-backend pointing to the same backend; return 204 with lower-case headers.
- TypeScript: If you see “Cannot find module './index'” in express.d.ts, ensure the file ends with export {} and tsconfig includes src/**/*.d.ts.

## Extending the template
- Add a new endpoint:
  - Define OPTIONS with 204 + lower-case headers and route to the same backend.
  - Choose per-route rate limit and body size.
  - Validate inputs with zod; strip unknown fields.
  - For sensitive paths, verify tokens with revocation and consider Cache-Control: no-store.
- Replace in-memory repository with a DB (e.g., Cloud SQL, Firestore, AlloyDB); keep validation and bounds intact.

## When to consider a different pattern
- If you must block direct access to Cloud Run:
  - Require backend authentication on Cloud Run and have the gateway authenticate with a service account.
  - Move the end-user token into a custom header (e.g., X-User-Token) so the gateway can use Authorization for its own identity.
  - Or front services with an HTTPS Load Balancer and Cloud Armor for WAF and global rate limiting.

## License
- MIT