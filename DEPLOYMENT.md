# Deployment Guide

## Current Hosting Evidence

Passive DNS lookup shows GoDaddy name servers (`domaincontrol.com`) and GitHub Pages A/AAAA/CNAME records. The actual GoDaddy hosting plan is unknown. On 2026-12-30, `https://manyaenterprise.in` redirected to `https://www.manyaenterprise.in/` and both returned HTTP 200 over GitHub Pages HTTPS. However, the live HTML referenced `/src/main.tsx`; the browser rejected it as `application/octet-stream` for a module script, so React never rendered. No DNS, hosting, TLS, or repository setting was changed during this inspection.

This app requires a Node.js process and PostgreSQL for backend inquiry/admin features. GoDaddy shared hosting may not support this architecture; confirm the exact plan's Node process, reverse-proxy, persistent environment secret, and external database support before deployment. No hosting migration or purchase is implied.

## Release Requirements

- Supported Node.js 24 LTS or the supplied Node 24 multi-stage Docker image.
- PostgreSQL with TLS, the schema applied, app/migration roles separated, backups enabled, and an isolated staging database.
- `DATABASE_URL`, `APP_SECRET`, and `NODE_ENV=production` in the host secret manager. Optional `DATABASE_MIGRATION_URL` is restricted to operator jobs. Never bake secrets into Docker or frontend build variables.
- HTTPS termination and HTTP-to-HTTPS redirects at the chosen edge. Configure trusted proxy hops exactly; prevent direct access to the app port. The app emits HSTS only when it sees a trusted secure request.
- Admin credentials created by the operator CLI, not a default account or public registration.

## Node Host

```sh
npm ci
npm run check
npm test
npm audit
npm run db:migrate
npm run admin:user -- create admin@example.com admin
npm run build
NODE_ENV=production npm start
```

Inject `PORT`, `DATABASE_URL`, `APP_SECRET`, and proxy settings through the provider's runtime configuration. Run migration and admin bootstrap as a restricted one-off job before routing traffic. The admin CLI prompts for the password without echo.

## Docker Host

```sh
docker build -t manya-enterprise:<release-id> .
docker run --read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e TRUST_PROXY_HOPS=0 \
  manya-enterprise:<release-id>
```

Inject `DATABASE_URL` and `APP_SECRET` with the hosting platform's secret mechanism; do not expand secret values into a Docker CLI command or image layer. Validate read-only filesystem compatibility on staging; the server should not need persistent local writes. Docker is not installed in the current environment, so no image build is claimed.

## Static Hosting

GitHub Pages is the observed static host and supports the public brochure site plus client-side email/WhatsApp fallback, but not durable inquiry storage or the admin dashboard. The restored `.github/workflows/pages.yml` builds the Vite production app and deploys `dist/`; `public/CNAME` publishes `www.manyaenterprise.in`. Vite's `/` base is correct for this custom domain. The live origin will continue serving the old source artifact until the workflow is pushed, runs successfully, and publishes the new artifact. Verify the Pages custom-domain setting after deployment.

Static artifact check:

```sh
npm ci
npm run build:client
npm run verify:pages-build
```

The API/admin backend remains unavailable on GitHub Pages. Do not describe inquiry fallback as durable storage.

## Smoke Test and Rollback

1. In staging, verify `/api/health` reports database ready, images/media load, and public inquiry submission inserts exactly one row.
2. Verify `/api/admin/inquiries` returns 401 without a session; sign in at `/#admin`; test viewer read-only behavior, admin status change, logout, and audit event.
3. Verify browser cookies are Secure/HttpOnly/SameSite=Strict on HTTPS and the actual host sends CSP, HSTS, frame, and MIME protections.
4. Promote the tested immutable release image/commit. Retain the prior image and deployment revision.
5. Roll back by routing traffic to the previous immutable image/revision. Do not automatically reverse database migrations; use backward-compatible expand/migrate/contract changes. Restore data only after identifying the intended restore point and obtaining operator approval.

No production deployment has been run or authorized.
