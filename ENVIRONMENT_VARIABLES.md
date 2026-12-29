# Environment Variables

Set secrets only in local ignored `.env` files or the production secret manager. Never use `VITE_*` for secrets, commit real values, add secrets to image layers, or put credentials in command-line arguments/URLs.

| Variable | Required | Scope | Purpose |
|---|---|---|---|
| `NODE_ENV` | Production required | Runtime | Set to `production`; enables required database/secret checks, verified database TLS, Secure session cookies, and production headers. |
| `PORT` | Host-dependent | Runtime | HTTP listen port, default `3000`; public TLS belongs at the trusted edge. |
| `DATABASE_URL` | Production required | Runtime secret | Least-privilege PostgreSQL app connection string. Never exposed to browser. |
| `DATABASE_MIGRATION_URL` | Operator job | Secret | Optional elevated PostgreSQL connection for migrations and admin bootstrap; if absent those scripts use `DATABASE_URL`. Prefer separate credentials. |
| `DATABASE_CA_CERT` | Provider-dependent | Secret/config | PEM CA certificate chain for a private database CA. Production rejects untrusted certificates. Literal `\\n` sequences are expanded to newlines. |
| `APP_SECRET` | Production required | Runtime secret | At least 32 random bytes, used for CSRF signing, deduplication, and privacy-safe keyed limiter identifiers. Keep stable across restarts/replicas; rotation invalidates pending CSRF/pre-auth tokens and changes dedup/rate keys. |
| `TRUST_PROXY_HOPS` | No | Runtime config | Non-negative integer, default `0`. Set only to the exact fixed trusted proxy hop count when direct app access is blocked. |
| `INQUIRY_RETENTION_DAYS` | Purge command only | Operator job | Optional policy value from 30 to 3650 days for manual dry-run-first purge. No scheduled deletion is enabled by default. |
| `BACKUP_DIR` | Backup procedure | Operator job | Protected encrypted-volume location for temporary/logical backup artifacts. |
| `PGPASSFILE` | Provider-dependent | Operator job | Path to a mode-`0600` PostgreSQL password file when IAM authentication is unavailable. Avoid passwords in shell history/arguments. |

Generate `APP_SECRET` using a cryptographically secure secret manager or `openssl rand -base64 48`; store it only in the host secret manager. `.env.example` contains names/placeholders only. `ADMIN_API_TOKEN` is obsolete and no longer used.
