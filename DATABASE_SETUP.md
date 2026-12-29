# PostgreSQL Setup

## Architecture

The app uses PostgreSQL through `pg`. SQL is parameterized. Production startup requires `DATABASE_URL` and `APP_SECRET`; TLS certificate verification is enabled in production. The application stores inquiry PII, admin password hashes, opaque session-token hashes, privacy-safe rate-limit keys, and admin audit events. No database credentials are sent to the browser.

## Provisioning

1. Provision a managed PostgreSQL service or a host-approved PostgreSQL server. Require TLS for network connections, restrict ingress to the application and operator egress addresses, enable encryption at rest, and use automated provider snapshots/PITR.
2. Create separate roles: an owner/migration role used only for migrations and account bootstrap, and a least-privilege app role. Do not use the cloud provider's superuser for the web process.
3. Set `DATABASE_MIGRATION_URL` to the migration role and `DATABASE_URL` to the app role in the secret manager. If the provider uses a private CA, set `DATABASE_CA_CERT` to the PEM CA chain. Production connections reject unknown CAs.
4. From a trusted release job or operator shell, run `npm ci` and `npm run db:migrate`. Migrations are ordered, transactional, tracked in `schema_migrations`, and serialized with a PostgreSQL advisory lock.
5. Create the first admin interactively with `npm run admin:user -- create admin@example.com admin`. The command masks password input, enforces 14+ characters and bcrypt cost 12. Do not pass passwords as arguments or environment variables.
6. Configure app-role grants. Exact grant syntax depends on the database owner/schema. A starting outline after migration:

```sql
GRANT CONNECT ON DATABASE manya TO manya_app;
GRANT USAGE ON SCHEMA public TO manya_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON inquiries TO manya_app;
GRANT SELECT, UPDATE ON admin_users TO manya_app;
GRANT SELECT, INSERT, DELETE ON admin_sessions TO manya_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON admin_login_limits, inquiry_rate_limits TO manya_app;
GRANT INSERT ON admin_audit_events TO manya_app;
GRANT USAGE, SELECT ON SEQUENCE admin_audit_events_id_seq TO manya_app;
```

Have the database owner validate grants against the chosen schema/default privileges. Keep DDL and user creation on the migration/operator credential, not the web-app credential.

## Schema and Retention

`migrations/001_initial_schema.sql` creates inquiries with status checks, timestamps, unique references, duplicate keys and indexes; admin users/sessions/login limits; and audit events. An HMAC-based deduplication key and distributed rate-limit key avoid retaining raw request IPs. Deletion is explicit and audited. No automatic inquiry deletion is enabled by default. Choose a retention period with the business/privacy owner and run the dry-run-first `npm run db:purge-inquiries` process only after backing up.

## Local Development and Tests

Copy `.env.example` to `.env`, set a local `DATABASE_URL`, and set `APP_SECRET` to at least 32 random bytes. Run `npm run db:migrate`, then `npm run dev`. The regression suite uses PGlite (PostgreSQL-compatible embedded engine) and does not connect to production. It validates persistence across repository calls, duplicate suppression, API authentication/authorization, status changes, and audit records. A managed PostgreSQL staging integration test remains required before production.

## Troubleshooting

- Missing `DATABASE_URL`: production startup fails closed; development inquiry submissions return 503 and preserve client-side email/WhatsApp fallback.
- Health returns 503: verify the database endpoint, network allowlist, TLS CA, credentials, and migrations. Responses do not expose connection details.
- Migration failure: inspect the migration job's structured event/code, restore the failed transaction state, and resolve the migration before deploying app code. Never manually mark a migration applied without reviewing schema state.
- Pool pressure: review database connection limits and application replica count before increasing `max` in `server/db/pool.ts`.
