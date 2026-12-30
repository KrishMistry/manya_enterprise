# Security Audit Report

**Assessment date:** 2026-12-30
**Checkpoint:** `6bc48e0` (`Add PostgreSQL persistence and admin portal`); Pages repair changes in this assessment remain local and unpushed.
**Scope:** Tracked application source, package manifests/lockfile, environment examples, Dockerfile, Vite configuration, build scripts, Git filename history for common secret-file names, plus passive DNS/HTTPS metadata for the two named hostnames. No production API writes, authenticated access, exploit payloads, or stress testing were performed.

## Executive Summary

The app is a public React business website with an Express API, PostgreSQL-backed inquiry repository, server-managed administrator sessions, and a hidden admin UI at `/#admin`. The implementation now includes schema migrations, password hashing, role checks, CSRF defenses, distributed rate limits, privacy-safe duplicate suppression, paginated inquiry management, audit events, and operator-only account lifecycle commands. Local integration tests use PGlite; no production database was configured.

The confirmed blank-screen cause was GitHub Pages serving source `index.html` with `/src/main.tsx`; the browser rejected the `.tsx` file as `application/octet-stream`. The Vite Pages workflow succeeded, and the repository Pages URL serves bundled JS/CSS. Relative bundle/media URLs were browser-tested under `/manya_enterprise/`. Authoritative GoDaddy DNS currently returns `www CNAME -> manyaenterprise.in` rather than the direct `krishmistry.github.io` target, and only one of four official Pages AAAA records is present. Correcting DNS and verifying the custom domain remain owner actions. No production PostgreSQL provider, automated backups, restore test, monitoring account, or host plan has been configured.

**Current readiness:** application features are implemented and locally verified; **not production-ready** until the owner selects/configures hosting and PostgreSQL, resolves live DNS/TLS, runs Node 24 CI, and verifies backup/restore and monitoring in staging.

## Technology and Architecture

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4.
- **Backend:** Node.js 24 LTS minimum, Express 4, TypeScript bundled with esbuild. The local verification runtime was Node 26.13.1.
- **Storage:** PostgreSQL via `pg`; migrations in `migrations/`; PGlite used only for local integration testing. No production database credentials/provider are configured.
- **Public API:** `GET /api/health`, `GET /api/company`, `GET /api/services`, `GET /api/services/:id`, `POST /api/inquiries`.
- **Protected API:** `/api/admin/*` uses bcrypt-backed admin accounts, opaque hashed PostgreSQL sessions, Secure/HttpOnly/SameSite cookies, CSRF tokens, database-backed login throttling, and `admin`/`viewer` roles. There is no MFA or public password reset; operators create/reset accounts through a masked CLI.
- **External services:** Google Fonts, Google Maps embed, mailto/Gmail/Outlook compose URLs, and WhatsApp links. The Google GenAI package and its sample key were unused and have been removed.
- **Hosting artifacts:** Node 24 Alpine multi-stage Docker image, non-root runtime, production-only runtime dependencies, and health check. GitHub CI/Dependabot and a Pages workflow are present. Pages workflow run `52705535343` succeeded on `ee73ce1`; the custom domain still points to the wrong GitHub Pages CNAME target. Actual GoDaddy hosting plan unknown.
- **Tests:** PGlite-backed API integration tests cover schema, inquiry persistence/deduplication, login, lockout, session cookies, CSRF, role authorization, pagination, status changes, logout, and audit events. No production DB, browser/mobile, load, Docker, DAST, or live pen test is claimed.

## Findings

| ID | Finding and severity | Affected area | Root cause and risk | Remediation / verification | Status |
|---|---|---|---|---|---|
| SEC-01 | Overly permissive CSP, **Medium** | `index.html`, `index.template.html`, `server.ts`, `scripts/build-single-html.mjs` | The old policy allowed arbitrary HTTPS resources and `unsafe-eval`; tightening it without special handling would also block the standalone build's generated inline script. | Restricted scripts to self, removed `unsafe-eval`, scoped fonts and map frames to observed origins, and added a build-specific SHA-256 authorization for the exact standalone inline module. Production headers and generated HTML are regression-checked. | Fixed |
| SEC-02 | Unverified proxy-header trust, **Medium** | `server.ts`, `server/routes/inquiries.ts` | `trust proxy` was hardcoded to one hop; origin validation also accepted `X-Forwarded-Host` directly. This could make client IP/origin decisions depend on attacker-controlled headers when deployment topology did not match assumptions. | Proxy trust now defaults to zero and is configurable with `TRUST_PROXY_HOPS`; Origin checks use the request Host, not an unverified forwarded-host. Tests verify spoofed XFF cannot evade the limiter and spoofed XFH cannot satisfy Origin validation. | Fixed in code; proxy topology remains deployment-dependent |
| SEC-03 | Inquiry throttling was process-local, **Medium** | `server/routes/inquiries.ts`, `migrations/001_initial_schema.sql` | A process-local limiter could be bypassed across replicas/restarts and stored raw address keys in memory. | Atomic PostgreSQL counters now apply the 5/5-minute rule across replicas; keys are HMACs of client IPs, not raw IPs. Local integration verifies the limit. Production behavior awaits a configured database. | Fixed in code; staging verification pending |
| SEC-04 | Unnecessary client metadata retention, **Low** | `server/routes/inquiries.ts`, `server/storage/inquiryStore.ts`, `server/types/backend.ts` | Submitted IP and User-Agent were stored and returned by the admin read API despite not being required by the inquiry workflow. | Removed those fields from stored records. Regression verifies the admin response omits both. | Fixed |
| SEC-05 | Production inquiry durability not yet configured, **High** | `server/db/pool.ts`, `server/storage/inquiryStore.ts`, migrations | The former in-memory store lost records on restart. The app now uses PostgreSQL, but no production database provider or credentials exist in the workspace. | Added normalized relational schema, migrations, TLS-verifying connection pool, constraints/indexes, parameterized CRUD, pagination, duplicate suppression, and PGlite persistence tests. Production start fails closed without `DATABASE_URL`. | Application fixed and locally tested; production provisioning/staging test unresolved |
| SEC-06 | Admin account recovery/MFA not integrated, **Medium** | `server/routes/admin.ts`, `scripts/admin-user.mjs` | Password recovery uses operator access; no MFA or self-service recovery provider exists. Compromised admin credentials remain sensitive. | Individual accounts, bcrypt cost 12, 8-hour hashed sessions, logout invalidation, Secure/HttpOnly/SameSite cookies, CSRF, independent IP/account DB lockouts, and admin/viewer roles implemented and locally tested. Operators can reset passwords with session invalidation. MFA and identity-provider integration remain optional future controls. | Core system fixed and tested; MFA remains residual |
| SEC-07 | TLS and host-level header posture unverified, **Medium** | `server.ts`, Docker/hosting configuration | The app serves HTTP and relies on a hosting proxy for public HTTPS. HSTS is sent only when Express sees a secure request; static hosting cannot set all server response headers through HTML metadata. | Production now sets HSTS on secure requests, plus `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`. Configure TLS termination, exact trusted proxy hops, origin firewalling, and equivalent headers on static hosts. No live host was tested. | Unresolved at infrastructure boundary |
| SEC-08 | No automated CI/security checks or regression suite, **Low** | `.github/workflows/ci.yml`, `tests/security.test.mjs` | There was no CI workflow and no test files. | Added read-only CI for `npm ci`, high-severity dependency audit, typecheck, build, and HTTP regression tests. Local suite passed. GitHub-hosted execution itself has not yet run. | Fixed in repository; remote run pending |
| SEC-09 | External monitoring/alerting not configured, **Medium** | `server/app.ts`, `server/db/pool.ts`, `MONITORING.md` | The application previously had only basic console output and a static health endpoint. | Added request IDs, JSON request completion/failure events, database pool error events, login-failure events, database-aware health check, and host monitoring guide. No provider, alert destination, retention, or live monitor is configured. | App signals implemented; external monitoring unresolved |
| SEC-10 | Backup automation and restore not verified, **High** | `BACKUP_AND_RECOVERY.md`, database operations | A schema exists, but no production database/provider or backup destination/schedule is configured. | Added backup/restore commands, encryption/retention guidance, restore-test procedure, and dry-run-first retention purge. No backup or restore was executed; do not claim recoverability until staged restore succeeds. | Unresolved operational requirement |
| SEC-11 | Unused external SDK in dependency graph, **Low** | `package.json`, lockfile, `.env.example` | `@google/genai` and a sample `GEMINI_API_KEY` were not referenced by app/server/build code, unnecessarily increasing supply-chain surface and implying an unused secret requirement. | Removed the package and placeholder. Full `npm audit` reported zero vulnerabilities after removal. | Fixed |
| SEC-12 | Static build omitted source media and referenced public files at the wrong path, **Medium** | `vite.config.ts`, `src/data/mediaAssets.ts`, `src/data/companyData.ts`, `src/components/Footer.tsx`, `src/components/Navbar.tsx`, `src/components/pages/HomePage.tsx`, HTML entry files | UI media paths were string literals under `/src/assets` and `/public/assets`; Vite does not copy source assets referenced this way, and it copies `public/` contents to `/assets`, not `/public/assets`. Static deployments could show broken images/video. | Vite now copies source images to `dist/src/assets/images`; public-media URLs now point to `/assets`, consistent with Vite and Express. Regression checks verify files exist and image URLs return 200 from the production server. | Fixed and locally verified |
| SEC-13 | Standalone output script blocked by its CSP, **Medium** | `index.template.html`, `scripts/build-single-html.mjs` | The standalone builder replaces the external module with an inline module, while the strict `script-src 'self'` policy blocks inline execution. | Builder calculates the SHA-256 of the exact generated inline module and adds only that hash to the standalone policy. It no longer rewrites tracked root HTML. Regression test recomputes and compares the hash. | Fixed and locally verified |
| SEC-14 | End-of-life Node.js runtime selected for production, **High** | `Dockerfile`, `.github/workflows/ci.yml`, `package.json`, `README.md` | The project targeted Node 20 after its published EOL date (March 24, 2026), so production runtime security updates were no longer assured. | Raised the minimum engine and Docker/CI runtime to Node 24 LTS. Local checks use Node 26.13.1; Docker is unavailable locally and the Node 24 CI job has not yet run remotely. EOL evidence: [official Node.js release schedule](https://nodejs.org/en/about/previous-releases). | Fixed in configuration; target-runtime execution pending CI |
| SEC-15 | GitHub Pages publish workflow absent, **High** | `.github/workflows/pages.yml`, `public/CNAME` | The workflow had been removed while DNS still targeted GitHub Pages, so no Vite build was published from the repository. | Added Actions workflow to build, verify, upload, and deploy `dist/`; added canonical `www.manyaenterprise.in` CNAME. GitHub run `52705535343` succeeded and the project Pages URL serves the bundle. | Fixed and deployed |
| SEC-16 | Live blank screen from serving development TypeScript entry, **High** | Live `/index.html`, `/src/main.tsx`; Vite build/deployment | Stale HTML referenced `/src/main.tsx`; browser reported a module MIME error because GitHub Pages returned `application/octet-stream`. | Pages workflow now deploys built hashed JS/CSS; `verify-pages-build.mjs` rejects development entries and absent assets. Project Pages URL contains the built entry. | Fixed on project URL; custom domain DNS remains mispointed |
| SEC-17 | Project Pages asset paths escaped repository prefix, **Medium** | `vite.config.ts`, HTML/media URL references, `scripts/verify-pages-build.mjs` | Absolute `/assets/...` URLs resolve at the domain root, not beneath `/manya_enterprise/`, causing bundle/media 404s at the project URL. | Vite base and media references now use `./` relative URLs, compatible with both the project prefix and custom domain. Artifact verifier checks relative bundle paths and files. Simulated project-prefix browser loaded the homepage and images without JS errors. | Fixed and locally verified; custom-domain DNS correction pending |
| SEC-15 | Competing source/Jekyll Pages workflows, **High** | `.github/workflows/pages.yml`, `.github/workflows/static.yml`, `.github/workflows/jekyll-gh-pages.yml` | Separate workflows uploaded the whole repository or Jekyll output and raced against the Vite artifact deployment, allowing source HTML to replace built output. | Remove the two conflicting workflows; retain only the Pages workflow that builds, verifies, and deploys `dist/`. Pending push of workflow cleanup. | Cleanup prepared locally |
| SEC-16 | Live blank screen from serving development TypeScript entry, **High** | Live `/index.html`, `/src/main.tsx`; Vite build/deployment | Stale HTML referenced `/src/main.tsx`; browser rejected it with MIME `application/octet-stream`. | Vite artifact workflow now deploys hashed JS/CSS; latest project Pages URL was browser-verified to render. | Fixed on project Pages URL |
| SEC-17 | Project Pages asset paths escaped repository prefix, **Medium** | `vite.config.ts`, HTML/media URL references, `scripts/verify-pages-build.mjs` | Absolute `/assets/...` URLs escaped `/manya_enterprise/`, causing JS/CSS/media 404s at the project URL. | Relative Vite base and media paths now work under project prefix and domain root; simulated browser verified homepage/images with no JS errors. | Fixed and locally verified |
| SEC-18 | Custom-domain DNS CNAME and IPv6 records incomplete, **High** | GoDaddy authoritative DNS for apex and `www` | Both authoritative nameservers return `www CNAME -> manyaenterprise.in`, not the required direct `krishmistry.github.io`; apex has all four A records but only `2606:50c0:8000::153` AAAA. | Runbook documents the direct CNAME target and three additional GitHub Pages AAAA records. DNS account access is unavailable, so no records were changed. | Unresolved; owner action required |

## Mandatory Review Coverage

| # | Topic | Result |
|---|---|---|
| 1 | Frontend API keys/secrets | No application key use was found in source. The unused Gemini placeholder was removed. Actual production secret values were not inspected. |
| 2 | Authentication and roles | Per-admin bcrypt accounts, server sessions, CSRF, login throttling, and admin/viewer roles implemented. No MFA or self-service recovery; see SEC-06. |
| 3 | SQL injection | PostgreSQL repository uses parameterized values and fixed SQL templates; PGlite integration covers create/search/status/delete. No production-provider pen test was run. |
| 4 | XSS | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or equivalent sink was found in app source. React text rendering escapes values; CSP is tightened. Keep sanitization contextual rather than treating regex stripping as the XSS boundary. |
| 5 | Password security | Admin passwords are bcrypt-hashed at cost 12; CLI enforces 14+ characters and never accepts password args. No end-user password feature exists. |
| 6 | CORS | No permissive CORS middleware is configured. Browser API use is same-origin; inquiry Origin validation now ignores untrusted forwarded-host values. CORS is not treated as authorization. |
| 7 | Environment/GitHub secrets | `.env*` is ignored except `.env.example`; no local `.env` files were present. Filename-only Git history search found no common `.env`/key-file paths. No full historical secret scanner or GitHub secret settings review was available. |
| 8 | Rate limiting/DoS | 16 KiB request limits, honeypot, DB-backed distributed 5/5-minute inquiry throttle, and 5-per-15-minute login throttle. Host WAF/CDN protection remains unconfigured. |
| 9 | IDOR/object authorization | Inquiry details/mutations require a valid session; status/delete additionally require admin role and CSRF. Local viewer/admin tests pass. No owner-specific user records exist. |
| 10 | Dependencies | `npm audit` reported zero vulnerabilities for the lockfile. Unused GenAI SDK removed. No independent malware, provenance, or SBOM scan was run. |
| 11 | Database schema | Relational schema includes constraints, unique references, timestamps, role checks and migration tracking. Production migrations remain unrun. |
| 12 | N+1/indexes | Admin list uses a bounded page plus count/search query; indexes cover creation time, status/time, deduplication, session expiry and audit access. No production query-plan profiling was possible. |
| 13 | Caching | API responses use `no-store`; hashed production assets are immutable and HTML is not cached long-term. CDN behavior is host-dependent. |
| 14 | Error handling | JSON parse errors and oversized bodies receive safe 400/413 responses; database/API errors are generic to callers and log request IDs plus codes only. |
| 15 | Logs/monitoring | Structured request, DB pool, login-failure, and health signals exist; external log retention and alert destinations remain unconfigured. |
| 16 | Backups/rollback | PostgreSQL backup/restore runbook and immutable app rollback steps documented; no provider backup or restore has been executed (SEC-10). |
| 17 | Tests | PGlite-backed API tests cover persistence, duplicate suppression, login throttling, CSRF, roles, pagination, status/delete, sessions, and audit events. No production-provider/browser/load tests claimed. |
| 18 | Structure/duplication | Routes, storage, API client, and UI are separated. No broad restructure was justified by this audit. |
| 19 | Patch regression risk | Each security change was followed by typecheck or production-build HTTP regression execution. Build and tests are repeated after all changes. |
| 20 | Debuggability/maintenance | Request IDs, redacted structured logs, CI, admin/database docs, deployment and recovery runbooks exist. Provider-side dashboards/runbooks still require owner setup. |

## Additional 18-Point Review

| # | Topic | Result, evidence, and disposition |
|---|---|---|
| 21 | SQL injection | PostgreSQL repository uses parameterized values and fixed SQL templates; PGlite integration covers create/search/status/delete. No production-provider pen test was run. |
| 22 | XSS | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` was found in the app. React renders submitted text as text; strict CSP and safe external links provide additional controls. Browser-based payload testing was not run. |
| 23 | CSRF | Admin cookie mutations require an HMAC CSRF token and full same-origin scheme/host check. Public inquiry POST checks Origin when provided and is unauthenticated by design. |
| 24 | SSRF | No server-side user-controlled URL fetching, webhook target, import, or image-processing route was found. Browser links and Google Maps iframe target fixed domains. |
| 25 | CORS | No CORS middleware or wildcard origin policy is configured. APIs are intended to be same-origin. Origin checks are not treated as authentication. |
| 26 | RCE | No runtime dynamic code evaluation or user-controlled command execution was found. The standalone build uses `execSync` for a constant local `npm exec vite -- build` command; it does not interpolate request/input data. |
| 27 | Prompt injection | No AI feature, agent, tool, or document processing exists. The unused GenAI SDK/key placeholder was removed. Prompt injection and AI data leakage are N/A for this codebase. |
| 28 | Session hijacking | Opaque random session tokens are hashed in DB, Secure/HttpOnly/SameSite Strict cookies expire after eight hours, logout deletes the session, and CSRF tokens are required for mutations. Rotation/revocation is operator-controlled. |
| 29 | Exposed API keys | No application API key was found in current source; unused Gemini key placeholder was removed. No local `.env` was present. A full historical content-based secret scan was not run because Gitleaks is unavailable. |
| 30 | Unauthenticated endpoints | Health, company/service catalog, and inquiry creation are intentionally public. All admin endpoints require session auth; integration tests verify no-session access returns 401. |
| 31 | Mass assignment | Public inquiry POST selects allowlisted fields; status mutation accepts only a validated status and generated IDs/roles are server-owned. |
| 32 | Webhooks | No inbound webhook endpoint or event-triggered integration exists. Signature/replay controls are therefore N/A. |
| 33 | Public storage buckets | No cloud bucket or upload storage is configured. `public/` contains intended website media only; dotfiles are denied by Express static middleware. Cloud storage policies could not be inspected because no cloud configuration/access was provided. |
| 34 | Input validation | Server validates object body, honeypot, bounded/sanitized strings, required name/email/phone, service allowlist, and urgency allowlist/default. Fields are manually validated rather than through a schema library; unexpected properties are ignored. |
| 35 | File upload validation | No upload endpoint or user-controlled file processing exists. Public media are repository assets. |
| 36 | Excessive AI permissions | No AI tools, agent, or model integration is used. N/A; unused AI dependency removed. |
| 37 | Privilege escalation | Admin/viewer roles are checked server-side on mutations; viewer update/delete attempts are integration-tested as 403. No public role mutation/account creation exists. |
| 38 | Authentication bypass | Login verifies bcrypt hashes, enforces DB-backed throttling, rotates pre-auth to authenticated session, and logout invalidates the server record. Missing session returns 401. MFA remains absent. |

## Additional Review

- **CSRF/session:** admin uses cookie-backed sessions, SameSite Strict/HttpOnly/Secure production cookies, server-side expiry/revocation and CSRF. Public inquiry requests are Origin-checked when an Origin header is present. Origin checks are not authentication.
- **API validation/data exposure:** request bodies are capped at 16 KiB, fields are explicitly selected, strings are bounded, service/urgency values are allowlisted/defaulted, and all admin inquiry reads require session auth. Admin output intentionally contains submitted contact details.
- **SQL, SSRF, command injection, uploads, deserialization, and webhooks:** parameterized PostgreSQL access exists; no user-controlled outbound request, upload route, unsafe deserializer, or webhook surface was found. The build/migration scripts use fixed local paths/commands, not request-supplied shell input.
- **Path traversal/open redirect:** static serving uses Express static middleware with dotfiles denied. No user-controlled redirect target was found; generated outbound links use fixed service URLs and encoded form content.
- **Security headers:** CSP is now restricted to self, Google Fonts, and the observed Google Maps frames; script eval and broad HTTPS defaults are removed. Inline styles remain allowed because the UI uses an inline style for its hidden form honeypot. The standalone build permits only its exact inline app bundle by hash. Production frame protections and conditional HSTS are emitted by Express; actual public headers were not healthy/verified because host TLS is misconfigured.
- **Deployment pipeline:** the new workflow has `contents: read` only and does not deploy or use secrets. Actions are referenced by major-version tags, not immutable SHAs; pin action SHAs according to repository supply-chain policy if required.
- **External service/privacy:** Google Fonts/Maps, email compose providers, and WhatsApp receive requests or data when users follow the corresponding UI actions. No server-side email delivery integration was found.

## Scorecard

Scale: **0** absent/not assessable; **1** weak or operationally unverified; **2** basic controls with material gaps; **3** implemented and locally verified; **4** layered controls with operational evidence. Ratings describe reviewed evidence, not a compliance certification. No aggregate score is calculated.

| Area | Rating | Evidence and gap |
|---|---:|---|
| Authentication | 3 | Bcrypt accounts, server-side sessions, login throttling, logout and operator reset tested locally; no MFA/provider login. |
| Authorization | 3 | Role checks for admin/viewer and mutation routes tested locally; repository/production roles need setup. |
| API security | 3 | Validation, request limits, CSRF/Origin, no-store, DB-backed limits, safe errors, and integration tests. |
| Database security | 2 | Relational schema, parameterized repository, TLS verification, least-privilege guidance, and PGlite tests; no production DB audit. |
| Frontend security | 3 | React escaping, no unsafe HTML sinks found, restrictive CSP, admin credentials not stored in browser storage; no browser-driven CSP run. |
| Backend security | 3 | Production fail-closed config, DB persistence, admin auth, request limits, structured redacted logs, graceful shutdown, and tests. |
| AI security | N/A | No AI feature, agent, or model API is present or used. |
| Infrastructure | 2 | Project Pages deployment is successful over HTTPS and prefix paths are browser-tested; `www` CNAME points at the wrong Pages host until manually corrected. Hosting plan/firewall/secret manager unavailable. |
| Dependency security | 3 | Lockfile audit clean; no independent provenance/SBOM review. |
| Logging/monitoring | 2 | Structured redacted signals and DB health check implemented; no host log retention, uptime monitor, or alerting configured. |
| Backup/recovery | 1 | Detailed commands and restore runbook exist; no automated provider backup or restore test. |
| Testing/maintainability | 3 | Clean-install build, PGlite integration suite, CI and operational docs; no live provider/browser/load tests. |

## Verification

- `npm ci`: **passed**, installed 159 packages and reported 0 vulnerabilities.
- `npm audit`: **0 vulnerabilities reported** after removing the unused SDK and adding the database/auth dependencies.
- `npm test`: **passed**, regular/standalone builds plus 9 named integration checks (10 tests reported including suite wrapper).
- `npm run typecheck` and `npm run check`: **passed** after the final application changes.
- Production startup without `DATABASE_URL`/`APP_SECRET`: **verified fail-closed**, emitted only a redacted `configuration_error` event and exited.
- Migration command without a database URL: **verified fail-closed** with a clear configuration message; no remote connection was attempted.
- PostgreSQL test engine: embedded PGlite; tests do not establish managed PostgreSQL provider compatibility or TLS connectivity.
- Local Node.js runtime: `v26.13.1`; Docker image build and Node 24 CI execution were not possible/observed in this environment.
- Pages Actions run `52705535343` completed successfully for commit `ee73ce1`; later relative-asset updates are local and await a new push/deploy. `gh` CLI is unavailable, so repository-level branch protection, secret settings, Pages custom-domain settings, and installed integrations could not be inspected.
- `semgrep`, `gitleaks`, `trivy`, `docker`, and `actionlint`: unavailable in the local environment and not run. No OWASP ZAP/Burp browser scan, load test, or mobile-browser test was run.
- Passive live HTTPS/browser checks confirmed the project Pages URL serves built bundles; local simulation verified relative assets beneath `/manya_enterprise/`. Custom domain DNS still points to the wrong Pages hostname and serves stale source HTML. No exploit requests, API writes, or DNS changes were made.
- No live production database, hosting control panel, GoDaddy plan, DNS/TLS configuration change, GitHub settings, secret settings, backup, WAF, or restore was accessed or tested.

## Deployment Checklist

- [ ] Select and provision production PostgreSQL; run reviewed migrations and verify inquiry persistence in staging.
- [ ] Configure database network restrictions, least-privilege credentials, encryption, and migration rollback.
- [ ] Set `APP_SECRET` and `DATABASE_URL` in the host secret manager; use a separate restricted `DATABASE_MIGRATION_URL` for operator jobs where possible.
- [ ] Create named admin/viewer accounts using the masked operator CLI; restrict admin endpoints with a trusted network/identity-aware gateway where available.
- [ ] Terminate TLS at the trusted edge, redirect HTTP to HTTPS there, and verify HSTS on the public hostname.
- [ ] Set `TRUST_PROXY_HOPS` only to the exact trusted proxy count and prevent direct public access to the app container.
- [ ] Configure the hosting provider's security headers, especially when using static hosting; verify actual browser CSP and Maps/Fonts behavior.
- [ ] Run CI (`npm ci`, `npm audit`, typecheck, tests) against the release commit and review any advisory changes.
- [ ] Configure redacted centralized logs, uptime/error monitoring, alerting, retention, and incident response contacts.
- [ ] Schedule encrypted backups and perform a restore test before relying on inquiry retention.
- [ ] Deploy with a rollbackable image/revision; verify `/api/health`, inquiry submission, admin authorization, and static assets in staging.
- [ ] Confirm mailto/Gmail/Outlook/WhatsApp fallback behavior and privacy notices with the business owner.

### Application Deployment Steps

1. Use a provider/runtime that supports Node.js 24 LTS or build the supplied Dockerfile. Do not deploy on Node 20, which is EOL.
2. In CI or a clean release checkout, run `npm ci`, `npm run check`, `npm test`, and `npm audit`. Promote only the exact tested commit/artifact.
3. Configure `NODE_ENV=production`, the provider-assigned `PORT`, a random `APP_SECRET` of at least 32 bytes, `DATABASE_URL`, and `TRUST_PROXY_HOPS` in the host's secret manager. Never put secrets in `VITE_*`, frontend code, URLs, image layers, or logs. Configure `DATABASE_MIGRATION_URL` only in restricted operator jobs.
4. For a Node host, build with `npm ci && npm run build`, then start with `npm start`. For Docker, build with `docker build -t manya-enterprise:<release-id> .` and run the image with `NODE_ENV=production`, the host `PORT`, and secrets injected by the platform (not baked into image layers).
5. Configure the external reverse proxy to terminate TLS, redirect HTTP to HTTPS, block direct public access to the app port, and set the trusted proxy hop count accurately. Configure health checking against `/api/health`.
6. In staging, verify the site, static images/video, API health, inquiry persistence, 401 without a session, login, viewer/admin permissions, logout invalidation, and audit records. Confirm response CSP, HSTS over HTTPS, and frame protections using actual public headers.
7. Promote the tested immutable image/revision. Keep the prior image/revision available; application rollback is redeploying that exact prior artifact and rechecking health and inquiry flows.

### Storage Backup and Rollback

The application has PostgreSQL support, but no production database/provider is configured, so no production backup or restore has been run. Follow the provider-specific encrypted snapshot/PITR procedure in [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md), set retention and recovery targets with the owner, and restore into an isolated staging database before relying on data recovery. Use backward-compatible expand/migrate/contract changes; keep the prior application artifact and rollback steps documented until migrations are proven reversible or forward-recoverable.

## Maintenance Plan

- **Every pull request:** require the CI workflow in GitHub branch protection, review dependency-audit output, and inspect security-sensitive diffs for routes, auth, headers, validation, and dependency changes.
- **Weekly:** review Dependabot npm and GitHub Actions update proposals and run `npm audit`; apply updates on a branch and rerun `npm run check` and `npm test`.
- **Monthly:** review admin account/role access, `APP_SECRET` custody, hosting access, TLS and response headers, rate-limit behavior, error/uptime alerts, and access logs for sensitive-data minimization.
- **Before each release:** stage the exact release build, verify inquiry and admin flows, test the rollback artifact, and ensure the database backup is current once durable storage exists.
- **Daily after production PostgreSQL is provisioned:** verify provider-managed encrypted backups/PITR and alert on failures; retain according to business/legal policy and document the restore owner/runbook.
- **Quarterly:** perform a restore test, review privileges and external-service permissions, scan Git history for secrets with an approved scanner, and run a scoped OWASP ASVS/API Top 10 review. Use staging for DAST; do not stress or probe production without explicit authorization.
- **On suspected secret exposure:** revoke/rotate the affected credential first, audit use, then clean repository history only with owner approval and coordinated collaborator instructions.