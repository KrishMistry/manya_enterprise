# Administrator Guide

## Access Model

Open `/#admin` on the same origin as the website. Admin routes are not linked from public navigation. The server requires a PostgreSQL-backed account and session; route concealment is not access control.

Roles:

- `admin`: view/search/filter/paginate inquiries, view details, change status, delete after explicit browser confirmation, and sign out.
- `viewer`: view/search/filter/paginate inquiry records and details only. Status and delete operations are rejected server-side.

Login sessions are opaque random tokens; only SHA-256 token hashes are persisted. Production cookies are `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/`, use the `__Host-` prefix, and expire after eight hours. Mutations require an HMAC-derived CSRF header and matching same-origin `Origin`. The database stores bcrypt password hashes with cost 12. Five login attempts per IP/account key per 15-minute window are allowed; failure events do not log the submitted email/password.

## Bootstrap and Password Recovery

There is no public registration or password-reset endpoint. A database operator uses the restricted migration/bootstrap credential:

```sh
npm run db:migrate
npm run admin:user -- create admin@example.com admin
npm run admin:user -- create viewer@example.com viewer
npm run admin:user -- reset admin@example.com
```

Run interactively. Password input is masked, must be at least 14 characters and at most 72 UTF-8 bytes, and must be confirmed. Never pass a password as a CLI argument. Reset invalidates all sessions for that account and records an audit event. Disable an account by setting `disabled_at` through an approved operator procedure; all its existing sessions stop authenticating immediately.

## Admin Workflow

Use the search box for name/company/email/phone/reference, filter by status, navigate pages, and open a reference for details. Status changes and deletions require the `admin` role. Deletion is permanent at the application layer, audited, and should follow the organization's retention policy; backups are the recovery source. Do not export inquiry data to unmanaged devices. Minimize access and comply with the business privacy notice.

If the admin endpoint returns 503, check `/api/health` and database connectivity. If the browser says session expired, reload `/#admin` and sign in again. Use the `X-Request-ID` and redacted host logs for support; never share session cookies, passwords, database strings, or inquiry PII in tickets.
