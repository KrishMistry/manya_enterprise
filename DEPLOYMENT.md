# Deployment Guide

## Current Hosting Evidence

Authoritative GoDaddy nameservers are `ns29.domaincontrol.com` and `ns30.domaincontrol.com`. On 2026-12-30 both returned all four correct GitHub Pages apex A records, one AAAA record (`2606:50c0:8000::153`), and `www CNAME -> manyaenterprise.in`. GitHub Pages custom subdomains must CNAME directly to the account host `krishmistry.github.io`, not to the apex or another account. The Pages Action reports successful artifact deployment, but the live custom-domain HTML still serves `/src/main.tsx` as `application/octet-stream`; this is consistent with the repository Pages source still being set to branch publishing instead of GitHub Actions. The intended project Pages URL is `https://krishmistry.github.io/manya_enterprise/`. No DNS or Pages settings were changed during inspection.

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

GitHub Pages is the observed static host and supports the public brochure site plus client-side email/WhatsApp fallback, but not durable inquiry storage or the admin dashboard. The single `.github/workflows/pages.yml` workflow builds and deploys `dist/`; Actions run `52720192512` completed successfully for commit `1dd08f3`. Vite uses relative asset URLs so the artifact works under `/manya_enterprise/` and at a custom-domain root. `public/CNAME` publishes `www.manyaenterprise.in`. The live response still looks like branch-source HTML, so the repository's Pages source must be set to **GitHub Actions** in Settings.

Static artifact check:

```sh
npm ci
npm run build:client
npm run verify:pages-build
```

The API/admin backend remains unavailable on GitHub Pages. Do not describe inquiry fallback as durable storage.

### Custom Domain DNS

In GoDaddy DNS, make only these website-record changes:

| Type | Name | Value / action |
|---|---|---|
| A | `@` | Keep `185.199.108.153` |
| A | `@` | Keep `185.199.109.153` |
| A | `@` | Keep `185.199.110.153` |
| A | `@` | Keep `185.199.111.153` |
| AAAA | `@` | Keep `2606:50c0:8000::153` |
| AAAA | `@` | Add `2606:50c0:8001::153` |
| AAAA | `@` | Add `2606:50c0:8002::153` |
| AAAA | `@` | Add `2606:50c0:8003::153` |
| CNAME | `www` | Replace current `manyaenterprise.in` target with `krishmistry.github.io` |

These are GitHub's documented Pages apex IPv4/IPv6 addresses and the repository owner's observed Pages hostname. The apex A records are already correct; do not remove them. IPv6 is already published, so add the other three official AAAA addresses. Do not edit nameservers. Preserve all MX, SPF, DKIM, DMARC, verification TXT, and unrelated service records. Remove only an explicitly identified conflicting `www` record when replacing it with the direct CNAME.

In repository **Settings → Pages**:

1. Set **Build and deployment → Source** to **GitHub Actions**, not **Deploy from a branch**.
2. Confirm the custom domain is `www.manyaenterprise.in`; the Actions artifact includes `public/CNAME` as `dist/CNAME`.
3. Wait for GitHub DNS verification and certificate provisioning, then enable **Enforce HTTPS** when available.

Recheck both authoritative GoDaddy nameservers and public resolvers after saving; DNS may take up to 24 hours to propagate. No DNS/settings changes were made because GoDaddy/GitHub account access is unavailable here.

## Smoke Test and Rollback

1. In staging, verify `/api/health` reports database ready, images/media load, and public inquiry submission inserts exactly one row.
2. Verify `/api/admin/inquiries` returns 401 without a session; sign in at `/#admin`; test viewer read-only behavior, admin status change, logout, and audit event.
3. Verify browser cookies are Secure/HttpOnly/SameSite=Strict on HTTPS and the actual host sends CSP, HSTS, frame, and MIME protections.
4. Promote the tested immutable release image/commit. Retain the prior image and deployment revision.
5. Roll back by routing traffic to the previous immutable image/revision. Do not automatically reverse database migrations; use backward-compatible expand/migrate/contract changes. Restore data only after identifying the intended restore point and obtaining operator approval.

No production deployment has been run or authorized.
