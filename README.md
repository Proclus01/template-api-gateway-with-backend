# Google API Gateway + Cloud Run (Node 22 + TypeScript) Reference Template

Purpose
- A production-ready baseline for placing Google API Gateway in front of two Cloud Run backends written in TypeScript (Node 22+).
- Demonstrates explicit CORS handling, application-managed authentication/authorization, robust validation, rate limiting, and secure runtime defaults.
- Meant as a clear template to copy, adapt, and extend.

Highlights
- OpenAPI 2.0 (Swagger) spec for API Gateway with:
  - Explicit OPTIONS per path (204 responses, cacheable preflights, lower-case header names).
  - Backend anchors for DRY configs and APPEND_PATH_TO_ADDRESS.
  - disable_auth: true so the backend receives the original Authorization header unchanged.
- Two Cloud Run services:
  - authz-backend: authenticationExample and authorizationExample endpoints.
  - resource-backend: RESTexample endpoints (widgets CRUD).
- Security and reliability:
  - Per-instance rate limiting (express-rate-limit) with 429 + Retry-After.
  - Request body size limits (global and tighter per-route).
  - Firebase ID token verification with revocation checks on sensitive endpoints.
  - Minimal auth response payloads; Cache-Control: no-store on auth responses.
  - Helmet security headers (HSTS, nosniff). CSP disabled because this is a JSON API.
  - zod validation with explicit bounds; strips unknown fields.
  - Distroless Node 22 images; non-root runtime; request and header timeouts.
  - Structured JSON logging; Authorization header is never logged.
  - REST niceties: 201 + Location header; ETag support on GET; optional Idempotency-Key on POST.

Architecture (high level)
- Client → API Gateway → Cloud Run backends
- API Gateway
  - Forwards Authorization header unchanged (disable_auth: true).
  - Does not fabricate CORS responses; OPTIONS are proxied to the backends.
  - Adds Access-Control-Allow-Origin: * to proxied (non-preflight) responses.
- Backends
  - Return 204 on OPTIONS with lower-case Access-Control-Allow-Headers and Access-Control-Max-Age: 3600.
  - Verify tokens and enforce RBAC in application code.
  - Apply rate limits, validation, security headers, and structured logging.

Why forward Authorization unchanged (disable_auth: true)?
- We want the application to perform end-user authentication and authorization (e.g., verify Firebase ID tokens, check revocation, and apply RBAC) close to business logic.
- disable_auth: true ensures the API Gateway does not replace or remove the client’s Authorization header; the backend sees exactly what the client sent.
- Trade-off: The Cloud Run service will typically allow unauthenticated invocations, so it is reachable directly. This template mitigates the risk with app-layer auth, input validation, rate limiting, minimal responses, and secure headers.
- If you must prevent direct access entirely, use service-to-service authentication or front Cloud Run with an HTTPS Load Balancer and Cloud Armor (not covered by this template).

ASCII file map (what everything does and why)

```
├─ gateway-openapi.yaml
│  - API Gateway configuration (OpenAPI 2.0).
│  - Explicit OPTIONS per route; 204 responses; lower-case allow-headers; 1-hour preflight cache.
│  - Anchors (&authz_backend, &resource_backend) to de-duplicate backend configs.
│  - disable_auth: true forwards the client’s Authorization header to backends.
│  - Example endpoints:
│    • /example/authentication/verify-token (POST; minimal payload; no-store)
│    • /example/authorization/check-access (POST; RBAC decision; no-store)
│    • /example/widgets (GET, POST) and /example/widgets/{id} (GET, PATCH, DELETE)
│
├─ authz-backend/
│  ├─ package.json          - Node 22+; express, express-rate-limit, firebase-admin, helmet, zod; vitest for tests.
│  ├─ tsconfig.json         - Strict TypeScript settings.
│  ├─ vitest.config.ts      - Test runner config.
│  ├─ Dockerfile            - Multi-stage; distroless nodejs22 runtime; non-root.
│  ├─ src/
│  │  ├─ server.ts          - Entrypoint; trust proxy; helmet; global JSON limit; requestId; routes; timeouts.
│  │  ├─ types/             - App domain types + express locals augmentation.
│  │  ├─ services/          - TokenVerifier (Firebase verifyIdToken with revocation), AuthorizationService (RBAC).
│  │  ├─ http/middleware/   - CORS, rate limiting, security headers, request context, auth verification, errors.
│  │  ├─ validation/        - zod schemas for access checks (bounds; strip unknown fields).
│  │  └─ shared/            - Config (env validation); logger; common errors.
│  └─ test/
│     ├─ services/          - RBAC spec; TokenVerifier spec (firebase-admin mocked).
│     └─ validation/        - zod schema tests.
│
└─ resource-backend/
   ├─ package.json          - Node 22+; express, express-rate-limit, helmet, zod; vitest for tests.
   ├─ tsconfig.json         - Strict TypeScript settings.
   ├─ vitest.config.ts      - Test runner config.
   ├─ Dockerfile            - Multi-stage; distroless nodejs22 runtime; non-root.
   ├─ src/
   │  ├─ server.ts          - RESTexample (widgets) with ETag, Location, idempotency, rate limits, timeouts.
   │  ├─ repositories/      - InMemoryWidgetRepository (replace with DB as needed).
   │  ├─ http/middleware/   - CORS; helmet; IP rate limit; idempotency.
   │  ├─ validation/        - zod schemas (pagination/create/update) with explicit bounds.
   │  ├─ utils/             - external URL builder (X-Forwarded-*), ETag computation.
   │  └─ shared/            - Config (env validation); logger; errors.
   └─ test/
      ├─ repositories/      - Repository CRUD behavior.
      ├─ middleware/        - Idempotency store TTL behavior (fake timers).
      ├─ utils/             - ETag hashing stability.
      └─ validation/        - zod schema tests.
```

Prerequisites
- Node.js 22+ locally.
- gcloud CLI and a Google Cloud project with:
  - Cloud Run API enabled.
  - API Gateway API enabled.
  - Firebase project if you use Firebase ID tokens (service account must have permissions to verify tokens and check revocation).
- For local token verification with revocation checks, set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON that can call Firebase Auth admin APIs.

Configuration (environment variables)
```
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
```
- resource-backend (defaults shown):
```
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
```

Local development
- Auth backends verify tokens using firebase-admin; locally you should set GOOGLE_APPLICATION_CREDENTIALS to a service account JSON with appropriate Firebase Auth permissions if you want revocation checks to succeed.
- Start services:
  - authz-backend:
    - npm ci
    - npm run dev
  - resource-backend:
    - npm ci
    - npm run dev

Deploy to Cloud Run
- In each backend directory:
  - npm ci
  - npm run build
  - gcloud run deploy <service-name> --source . --region <REGION> --allow-unauthenticated --project <PROJECT_ID>
- Runtime notes:
  - Distroless Node 22 is non-root by default.
  - Prefer read-only filesystem if your app does not write to disk.
  - Scale min/max instances as needed.

Configure API Gateway
- In gateway-openapi.yaml:
  - Replace host with your API Gateway hostname.
  - Replace x-google-backend.address values with your Cloud Run service URLs.
- Create or update:
  - gcloud api-gateway apis create example-api --project <PROJECT_ID>     # one-time
  - gcloud api-gateway api-configs create example-api-config \
      --api=example-api \
      --openapi-spec=gateway-openapi.yaml \
      --project <PROJECT_ID> \
      --backend-auth-service-account=<SERVICE_ACCOUNT_EMAIL>
  - gcloud api-gateway gateways create example-gateway \
      --api=example-api \
      --api-config=example-api-config \
      --location=<REGION> \
      --project <PROJECT_ID>

Testing via curl (examples)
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

CORS behavior (explicit and portable)
- Each route has an OPTIONS operation returning:
  - 204 No Content
  - Access-Control-Allow-Origin: *
  - Access-Control-Allow-Methods: ...
  - Access-Control-Allow-Headers: authorization, content-type (lower-case for Safari/Firefox)
  - Access-Control-Max-Age: 3600 (cacheable preflight)
- API Gateway adds Access-Control-Allow-Origin: * to proxied responses; backends also set it for local/dev parity.

Security posture (implemented)
- App-managed authentication/authorization using the client’s Authorization header (unchanged by the gateway).
- Token revocation checks on auth-sensitive endpoints.
- Minimal auth response payload; Cache-Control: no-store on auth responses.
- Helmet security headers (HSTS, nosniff). CSP disabled for JSON APIs.
- Per-instance rate limits with standardized 429 responses and Retry-After.
- Tight body size limits; per-route limits for sensitive paths.
- Structured JSON logging with requestId; Authorization header never logged.
- Distroless Node 22 runtime; non-root; request/header timeouts to reduce slowloris.
- ETag support on GET; Idempotency-Key support (in-memory) for POST create.

Rate limiting semantics
- Enforced per instance (in-memory); effective limits scale with the number of Cloud Run instances.
- 429 responses include Retry-After (seconds) to guide compliant clients.

Validation semantics
- zod schemas define shapes and explicit bounds; unknown fields are stripped.
- Pagination: page ≥ 1; pageSize 1–100.
- Create/Update Widget: name ≤ 200; description ≤ 2000; ≤ 50 tags; each tag ≤ 64.

Observability and logging
- Every request receives an X-Request-Id; logs include requestId and basic context.
- Authz checks log “who did what” (uid, action, resourceId, allowed).
- Authorization header is never logged.

Unit tests (Vitest)
- Run in each backend:
  - npm ci
  - npm run test
  - npm run coverage
- Coverage includes:
  - authz-backend: RBAC logic; token verification (firebase-admin mocked); schema validation.
  - resource-backend: repository CRUD; idempotency TTL; ETag stability; schema validation.

Troubleshooting
- 401 Unauthorized: Check Authorization header format (“Bearer <token>”) and ensure the service account can verify and check revocation.
- 403 Forbidden: Token valid but RBAC denied; inspect roles on the token and AuthorizationService mapping.
- 429 Too Many Requests: You exceeded per-instance limits; tune env vars or scale instances.
- CORS preflight issues: Ensure each OPTIONS has x-google-backend pointing at the same Cloud Run backend; return 204 with the documented headers.

Extending the template
- Add a new endpoint:
  - Define OPTIONS with 204 + lower-case headers and route it to the same backend.
  - Choose per-route rate limit and body size.
  - Validate with zod; strip unknown fields.
  - For sensitive paths, verify tokens with revocation and consider Cache-Control: no-store.
- Replace in-memory repository with a real database; keep validation and bounds intact.

When to consider a different pattern
- If you must block direct access to Cloud Run:
  - Use Cloud Run “Authentication: Require” and have the gateway authenticate to the backend with a service account.
  - Move the end-user token into a custom header (e.g., X-User-Token) so the gateway can use Authorization for its own identity.
  - Or front the services with an HTTPS Load Balancer and Cloud Armor for WAF and global rate limiting.

License
- MIT