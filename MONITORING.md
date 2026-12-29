# Monitoring and Operations

## Implemented Signals

- `GET /api/health` performs `SELECT 1`; it returns `200` with database `ready` or `503` with a generic degraded state. It does not expose hostnames, SQL, stack traces, or credentials.
- Express emits JSON startup/shutdown events, request IDs, API request completion events (method, path, status, duration), redacted admin login failures, and database pool errors. Inquiry content, passwords, cookies, tokens, email, and raw IP are not logged.
- Docker has a health check against `/api/health`; container image builds are not locally verified because Docker is unavailable.

## Host Configuration Required

- Configure an uptime monitor to request `/api/health` every 1-5 minutes and alert on repeated non-200 responses.
- Route JSON stdout/stderr to the platform's protected log service. Set retention and access controls according to privacy policy; configure alerts for `server_start_failed`, `database_pool_error`, elevated 5xx/429 rates, repeated `admin_login_failed`, and missed health checks.
- Add host CPU, memory, disk, process restart, and PostgreSQL connection/storage/backup-failure alerts. These require the actual host/provider account.
- Do not enable HTTP request-body logging, authorization/cookie header logging, or SQL parameter logging.
- For a static-only deployment, configure equivalent CDN/host health checks and response-header monitoring; static hosting cannot implement the server API/database/admin features.

## Error Handling and Incident Triage

The API returns generic client errors and attaches an `X-Request-ID`. Match that ID to structured host logs. Do not copy secrets or submitted PII into incident tickets. Confirm database connectivity and provider status using an operator credential; rotate exposed credentials before sharing logs.

No third-party error-tracking integration or alert destination is configured. Choose a provider compatible with the hosting plan and supply credentials through its secret manager if richer exception tracking is required.
