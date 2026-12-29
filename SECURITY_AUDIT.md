# Security Audit Report

**Assessment date:** 2026-12-29  
**Checkpoint:** `039b1c8` (`Remove GitHub Pages deployment`); worktree was clean before this audit.  
**Scope:** Tracked application source, package manifests/lockfile, environment examples, Dockerfile, Vite configuration, build scripts, and Git filename history for common secret-file names. Local tests only; no production systems were contacted.

## Executive Summary

The app is a small public business website with a public inquiry API and two token-protected inquiry-read endpoints. It has no user login, database, or admin UI. The baseline had several useful controls (input bounds, API `no-store`, generic 500 responses, Docker non-root runtime, and a simple inquiry limiter), but its Content Security Policy was overly broad, proxy headers were trusted without configuration, and the rate-limit map did not honor its stated size ceiling. These application-level issues were corrected and covered with local HTTP regression tests.

The largest production risk remains data durability: inquiries live only in process memory, up to 100 records, and are lost on restart or deployment. There is also no verified production host/TLS configuration, centralized monitoring, or backup/restore process. Those require infrastructure and storage decisions and are not represented as fixed here.

**Current readiness:** improved application-layer baseline; not production-ready for durable inquiry operations until the unresolved infrastructure and persistence items in this report are addressed.

## Technology and Architecture

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4.
- **Backend:** Node.js 24 LTS minimum, Express 4, TypeScript bundled with esbuild. The local verification runtime was Node 26.13.1.
- **Storage:** in-memory `InquiryStore`; no SQL/NoSQL database, ORM, migration framework, or backup configuration exists.
- **Public API:** `GET /api/health`, `GET /api/company`, `GET /api/services`, `GET /api/services/:id`, `POST /api/inquiries`.
- **Protected API:** `GET /api/inquiries` and `GET /api/inquiries/stats`, guarded by a single `ADMIN_API_TOKEN` bearer secret. There is no login, session, password, MFA, or role hierarchy.
- **External services:** Google Fonts, Google Maps embed, mailto/Gmail/Outlook compose URLs, and WhatsApp links. The Google GenAI package and its sample key were unused and have been removed.
- **Hosting artifacts:** Docker multi-stage image runs as a non-root user and has a health check. The Express service binds to `0.0.0.0`; HTTPS termination, firewalling, runtime secrets, and durable storage are host responsibilities. A non-deploying GitHub Actions CI workflow and weekly Dependabot update configuration are added; no deployment workflow is present. No repository setting identifies GoDaddy or another confirmed production host, and Docker/`gh` are unavailable locally.
- **Tests:** no tests existed at audit start. Local artifact and HTTP regression checks now cover the built static output, CSP, input handling, origin validation, rate limiting, and admin access. No broad browser, load, or production tests are claimed.

## Findings

| ID | Finding and severity | Affected area | Root cause and risk | Remediation / verification | Status |
|---|---|---|---|---|---|
| SEC-01 | Overly permissive CSP, **Medium** | `index.html`, `index.template.html`, `server.ts`, `scripts/build-single-html.mjs` | The old policy allowed arbitrary HTTPS resources and `unsafe-eval`; tightening it without special handling would also block the standalone build's generated inline script. | Restricted scripts to self, removed `unsafe-eval`, scoped fonts and map frames to observed origins, and added a build-specific SHA-256 authorization for the exact standalone inline module. Production headers and generated HTML are regression-checked. | Fixed |
| SEC-02 | Unverified proxy-header trust, **Medium** | `server.ts`, `server/routes/inquiries.ts` | `trust proxy` was hardcoded to one hop; origin validation also accepted `X-Forwarded-Host` directly. This could make client IP/origin decisions depend on attacker-controlled headers when deployment topology did not match assumptions. | Proxy trust now defaults to zero and is configurable with `TRUST_PROXY_HOPS`; Origin checks use the request Host, not an unverified forwarded-host. Tests verify spoofed XFF cannot evade the limiter and spoofed XFH cannot satisfy Origin validation. | Fixed in code; proxy topology remains deployment-dependent |
| SEC-03 | Rate-limit map exceeded its configured bound, **Medium** | `server/routes/inquiries.ts` | Stale entries were pruned, but a flood of distinct recent addresses could leave the map above its declared maximum. | Added LRU-style eviction after stale pruning. Local regression verifies the five-per-five-minute limit cannot be bypassed with forged forwarded IPs when proxy trust is off. Limiting remains per process, not distributed. | Fixed locally; distributed enforcement unresolved |
| SEC-04 | Unnecessary client metadata retention, **Low** | `server/routes/inquiries.ts`, `server/storage/inquiryStore.ts`, `server/types/backend.ts` | Submitted IP and User-Agent were stored and returned by the admin read API despite not being required by the inquiry workflow. | Removed those fields from stored records. Regression verifies the admin response omits both. | Fixed |
| SEC-05 | Inquiry records are volatile, **High** | `server/storage/inquiryStore.ts` | Records are kept only in process memory and capped at 100. Restart, deploy, crash, or multiple instances can lose or fragment submissions. | Documented accurately; no database choice, production credentials, migration path, or persistence requirement was supplied, so no database was introduced blindly. | Unresolved; blocks durable production inquiry logging |
| SEC-06 | Single shared admin bearer credential, **Medium** | `server/routes/inquiries.ts`, `ADMIN_API_TOKEN` | Admin reads have no individual identities, MFA, session lifecycle, or per-admin authorization. A leaked shared token exposes all retained inquiry PII; admin attempts are not separately rate-limited. | Existing constant-time comparison retained; configured tokens shorter than 32 bytes are refused, and docs require a random high-entropy secret. Protect the endpoint behind network access controls or an identity-aware gateway and add auth-attempt controls before exposing it broadly. | Partially mitigated; residual risk |
| SEC-07 | TLS and host-level header posture unverified, **Medium** | `server.ts`, Docker/hosting configuration | The app serves HTTP and relies on a hosting proxy for public HTTPS. HSTS is sent only when Express sees a secure request; static hosting cannot set all server response headers through HTML metadata. | Production now sets HSTS on secure requests, plus `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`. Configure TLS termination, exact trusted proxy hops, origin firewalling, and equivalent headers on static hosts. No live host was tested. | Unresolved at infrastructure boundary |
| SEC-08 | No automated CI/security checks or regression suite, **Low** | `.github/workflows/ci.yml`, `tests/security.test.mjs` | There was no CI workflow and no test files. | Added read-only CI for `npm ci`, high-severity dependency audit, typecheck, build, and HTTP regression tests. Local suite passed. GitHub-hosted execution itself has not yet run. | Fixed in repository; remote run pending |
| SEC-09 | Limited logging and monitoring, **Medium** | `server.ts`, hosting operations | Runtime output is console startup/fatal/error logging; there is no structured security-event stream, alerting, retention policy, or observed monitoring integration. | No sensitive request values were added to logs. Configure centralized redacted logs, uptime/error monitoring, retention, and alerts in the chosen host. | Unresolved operational requirement |
| SEC-10 | No durable backup or restore process, **High** | Storage/operations | There is no database or backup configuration to schedule, encrypt, retain, or restore. | No backups were changed or deleted. Establish durable storage, encrypted backups, retention, and a tested restore/rollback procedure before production use. | Unresolved operational requirement |
| SEC-11 | Unused external SDK in dependency graph, **Low** | `package.json`, lockfile, `.env.example` | `@google/genai` and a sample `GEMINI_API_KEY` were not referenced by app/server/build code, unnecessarily increasing supply-chain surface and implying an unused secret requirement. | Removed the package and placeholder. Full `npm audit` reported zero vulnerabilities after removal. | Fixed |
| SEC-12 | Static build omitted source media and referenced public files at the wrong path, **Medium** | `vite.config.ts`, `src/data/mediaAssets.ts`, `src/data/companyData.ts`, `src/components/Footer.tsx`, `src/components/Navbar.tsx`, `src/components/pages/HomePage.tsx`, HTML entry files | UI media paths were string literals under `/src/assets` and `/public/assets`; Vite does not copy source assets referenced this way, and it copies `public/` contents to `/assets`, not `/public/assets`. Static deployments could show broken images/video. | Vite now copies source images to `dist/src/assets/images`; public-media URLs now point to `/assets`, consistent with Vite and Express. Regression checks verify files exist and image URLs return 200 from the production server. | Fixed and locally verified |
| SEC-13 | Standalone output script blocked by its CSP, **Medium** | `index.template.html`, `scripts/build-single-html.mjs` | The standalone builder replaces the external module with an inline module, while the strict `script-src 'self'` policy blocks inline execution. | Builder calculates the SHA-256 of the exact generated inline module and adds only that hash to the standalone policy. It no longer rewrites tracked root HTML. Regression test recomputes and compares the hash. | Fixed and locally verified |
| SEC-14 | End-of-life Node.js runtime selected for production, **High** | `Dockerfile`, `.github/workflows/ci.yml`, `package.json`, `README.md` | The project targeted Node 20 after its published EOL date (March 24, 2026), so production runtime security updates were no longer assured. | Raised the minimum engine and Docker/CI runtime to Node 24 LTS. Local checks use Node 26.13.1; Docker is unavailable locally and the Node 24 CI job has not yet run remotely. EOL evidence: [official Node.js release schedule](https://nodejs.org/en/about/previous-releases). | Fixed in configuration; target-runtime execution pending CI |

## Mandatory Review Coverage

| # | Topic | Result |
|---|---|---|
| 1 | Frontend API keys/secrets | No application key use was found in source. The unused Gemini placeholder was removed. Actual production secret values were not inspected. |
| 2 | Authentication and roles | No user auth or role system exists. Admin reads use a shared bearer token; public catalog and inquiry routes are intentional. Shared-token residual is SEC-06. |
| 3 | SQL injection | Not applicable: no database/query layer exists. Reassess when persistence is added and use parameterized queries. |
| 4 | XSS | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or equivalent sink was found in app source. React text rendering escapes values; CSP is tightened. Keep sanitization contextual rather than treating regex stripping as the XSS boundary. |
| 5 | Password security | Not applicable: no password collection or authentication flow exists. |
| 6 | CORS | No permissive CORS middleware is configured. Browser API use is same-origin; inquiry Origin validation now ignores untrusted forwarded-host values. CORS is not treated as authorization. |
| 7 | Environment/GitHub secrets | `.env*` is ignored except `.env.example`; no local `.env` files were present. Filename-only Git history search found no common `.env`/key-file paths. No full historical secret scanner or GitHub secret settings review was available. |
| 8 | Rate limiting/DoS | Inquiry endpoint has body limits, a honeypot, and 5 submissions per 5 minutes per process/IP; the limiter map is now bounded. Distributed abuse and host-level WAF/CDN protections remain unresolved. |
| 9 | IDOR/object authorization | No user-owned records or inquiry-by-ID read/update/delete routes exist. Admin list access is globally protected by the shared token. |
| 10 | Dependencies | `npm audit` reported zero vulnerabilities for the lockfile. Unused GenAI SDK removed. No independent malware, provenance, or SBOM scan was run. |
| 11 | Database schema | Not applicable: no database/schema exists. Durable storage requires a deliberate data model and migration plan. |
| 12 | N+1/indexes | Not applicable: no database queries exist. |
| 13 | Caching | API responses use `no-store`; hashed production assets are immutable and HTML is not cached long-term. CDN behavior is host-dependent. |
| 14 | Error handling | JSON parse errors and oversized bodies receive safe 400/413 responses; unhandled errors return generic 500s. Server logs still need central monitoring. |
| 15 | Logs/monitoring | Basic console messages only; no verified structured log pipeline or alerting (SEC-09). |
| 16 | Backups/rollback | No persistent data or backup/restore process exists (SEC-05, SEC-10). |
| 17 | Tests | Added artifact and HTTP cases covering static media packaging/serving, CSP and standalone hash, malformed JSON, forged XFH, spoofed XFF throttling, admin gating, and metadata minimization. No broad coverage is claimed. |
| 18 | Structure/duplication | Routes, storage, API client, and UI are separated. No broad restructure was justified by this audit. |
| 19 | Patch regression risk | Each security change was followed by typecheck or production-build HTTP regression execution. Build and tests are repeated after all changes. |
| 20 | Debuggability/maintenance | Safe generic client errors exist; CI and reproducible local tests were added. Troubleshooting, structured operational logs, and incident runbooks remain host/team work. |

## Additional 18-Point Review

| # | Topic | Result, evidence, and disposition |
|---|---|---|
| 21 | SQL injection | Not applicable to current implementation: no database, ORM, or SQL queries exist. Add parameterized queries and database tests if persistence is introduced. |
| 22 | XSS | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` was found in the app. React renders submitted text as text; strict CSP and safe external links provide additional controls. Browser-based payload testing was not run. |
| 23 | CSRF | No cookie/session-authenticated state-changing API exists. Public inquiry submission checks Origin when provided; absent Origin remains allowed for non-browser clients, and no credentials/cookies authorize this endpoint. |
| 24 | SSRF | No server-side user-controlled URL fetching, webhook target, import, or image-processing route was found. Browser links and Google Maps iframe target fixed domains. |
| 25 | CORS | No CORS middleware or wildcard origin policy is configured. APIs are intended to be same-origin. Origin checks are not treated as authentication. |
| 26 | RCE | No runtime dynamic code evaluation or user-controlled command execution was found. The standalone build uses `execSync` for a constant local `npm exec vite -- build` command; it does not interpolate request/input data. |
| 27 | Prompt injection | No AI feature, agent, tool, or document processing exists. The unused GenAI SDK/key placeholder was removed. Prompt injection and AI data leakage are N/A for this codebase. |
| 28 | Session hijacking | No browser session or cookie auth exists. The admin bearer token is supplied as a server environment variable and compared in constant time; it has no expiry/rotation mechanism at app level. See SEC-06 and host-secret rotation checklist. |
| 29 | Exposed API keys | No application API key was found in current source; unused Gemini key placeholder was removed. No local `.env` was present. A full historical content-based secret scan was not run because Gitleaks is unavailable. |
| 30 | Unauthenticated endpoints | Health, company/service catalog, and inquiry creation are intentionally public. Inquiry listing/statistics require the bearer token; local tests verified no-token access returns 401. |
| 31 | Mass assignment | Inquiry POST explicitly constructs an allowlisted `InquiryFormData`; it does not spread the request body into stored state. Internal IDs/status are generated server-side. |
| 32 | Webhooks | No inbound webhook endpoint or event-triggered integration exists. Signature/replay controls are therefore N/A. |
| 33 | Public storage buckets | No cloud bucket or upload storage is configured. `public/` contains intended website media only; dotfiles are denied by Express static middleware. Cloud storage policies could not be inspected because no cloud configuration/access was provided. |
| 34 | Input validation | Server validates object body, honeypot, bounded/sanitized strings, required name/email/phone, service allowlist, and urgency allowlist/default. Fields are manually validated rather than through a schema library; unexpected properties are ignored. |
| 35 | File upload validation | No upload endpoint or user-controlled file processing exists. Public media are repository assets. |
| 36 | Excessive AI permissions | No AI tools, agent, or model integration is used. N/A; unused AI dependency removed. |
| 37 | Privilege escalation | There are no user roles or user-owned objects. Admin data access is separated behind `requireAdminToken`; token is a shared credential, not an identity/role system (SEC-06). |
| 38 | Authentication bypass | No login/password flows exist. Both sensitive inquiry read endpoints use the token middleware; local regression verified no-token access is rejected. Token expiry, identity, MFA, and gateway protection remain operational requirements. |

## Additional Review

- **CSRF/session:** no cookie-backed session exists. Bearer auth is sent explicitly; public inquiry requests are Origin-checked when an Origin header is present. Origin checks are not authentication.
- **API validation/data exposure:** request bodies are capped at 16 KiB, fields are explicitly selected, strings are bounded, service/urgency values are allowlisted/defaulted, and admin-only inquiry reads require the token. Admin output still intentionally contains submitted contact details.
- **SQL, SSRF, command injection, uploads, deserialization, and webhooks:** no matching database, user-controlled outbound request, upload route, unsafe deserializer, or webhook surface was found. The build script invokes a fixed local Vite command, not user-provided shell input.
- **Path traversal/open redirect:** static serving uses Express static middleware with dotfiles denied. No user-controlled redirect target was found; generated outbound links use fixed service URLs and encoded form content.
- **Security headers:** CSP is now restricted to self, Google Fonts, and the observed Google Maps frames; script eval and broad HTTPS defaults are removed. Inline styles remain allowed because the UI uses an inline style for its hidden form honeypot. The standalone build permits only its exact inline app bundle by hash. Production frame protections and conditional HSTS are emitted by Express.
- **Deployment pipeline:** the new workflow has `contents: read` only and does not deploy or use secrets. Actions are referenced by major-version tags, not immutable SHAs; pin action SHAs according to repository supply-chain policy if required.
- **External service/privacy:** Google Fonts/Maps, email compose providers, and WhatsApp receive requests or data when users follow the corresponding UI actions. No server-side email delivery integration was found.

## Scorecard

Scale: **0** absent/not assessable; **1** weak or operationally unverified; **2** basic controls with material gaps; **3** implemented and locally verified; **4** layered controls with operational evidence. Ratings describe reviewed evidence, not a compliance certification. No aggregate score is calculated.

| Area | Rating | Evidence and gap |
|---|---:|---|
| Authentication | 2 | Shared token gates admin reads; no identity, MFA, or session lifecycle. |
| Authorization | 2 | Admin/public route split exists; no per-user or per-object roles are needed by current features. |
| API security | 3 | Validation, request limits, Origin check, no-store, bounded throttling, safe errors; distributed limits remain. |
| Database security | 0 | No database exists. |
| Frontend security | 3 | React escaping, no unsafe HTML sinks found, restrictive CSP; no browser-driven CSP report run. |
| Backend security | 2 | Security middleware and protected admin routes exist; storage durability and admin auth depth remain. |
| AI security | N/A | No AI feature, agent, or model API is present or used. |
| Infrastructure | 1 | Non-root Docker runtime and healthcheck; public TLS, firewall, secrets, and headers were not observed live. |
| Dependency security | 3 | Lockfile audit clean; no independent provenance/SBOM review. |
| Logging/monitoring | 1 | Console output and health endpoint only; no central alerting evidence. |
| Backup/recovery | 0 | No durable database or verified restore process. |
| Testing/maintainability | 2 | Typecheck/build plus local artifact and HTTP security regressions; no broad test suite or coverage measurement. |

## Verification

- `npm audit`: **0 vulnerabilities reported** after removing the unused SDK.
- `npm test`: **passed**, regular and standalone production builds plus seven focused artifact/HTTP regression checks (8 tests reported including the suite).
- `npm run typecheck`: **passed**.
- `npm run check`: **passed**, final TypeScript check and regular production client/server build.
- Local Node.js runtime: `v26.13.1`; Docker image build and Node 24 CI execution were not possible/observed in this environment.
- GitHub Actions workflow and Dependabot configuration: added, but remote execution/update PR behavior is pending a push. `gh` CLI is unavailable, so repository-level branch protection, secret settings, Actions permissions, and installed integrations could not be inspected. No deployment was performed.
- `semgrep`, `gitleaks`, `trivy`, `docker`, and `actionlint`: unavailable in the local environment and not run. No OWASP ZAP/Burp browser scan, load test, or mobile-browser test was run.
- No live production endpoint, DNS/TLS configuration, GitHub repository settings, secret settings, database, backup, WAF, or restore process was accessed or tested.

## Deployment Checklist

- [ ] Select and provision durable database storage; migrate inquiry persistence from process memory.
- [ ] Configure database network restrictions, least-privilege credentials, encryption, and migration rollback.
- [ ] Set `ADMIN_API_TOKEN` using a random secret of at least 32 bytes; keep it in the host secret manager and rotate it safely.
- [ ] Restrict admin API reachability with VPN, firewall, or identity-aware gateway; add admin-attempt throttling and alerting.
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
3. Configure `NODE_ENV=production`, the provider-assigned `PORT`, and `ADMIN_API_TOKEN` in the host's secret manager. Generate a random token with at least 32 bytes; never put it in `VITE_*`, frontend code, or a URL. Leave it unset if admin reads are not required. Set `TRUST_PROXY_HOPS=0` unless the app is reachable only through a known, fixed number of trusted proxies.
4. For a Node host, build with `npm ci && npm run build`, then start with `npm start`. For Docker, build with `docker build -t manya-enterprise:<release-id> .` and run the image with `NODE_ENV=production`, the host `PORT`, and secrets injected by the platform (not baked into image layers).
5. Configure the external reverse proxy to terminate TLS, redirect HTTP to HTTPS, block direct public access to the app port, and set the trusted proxy hop count accurately. Configure health checking against `/api/health`.
6. In staging, verify the site, static images/video, API health, inquiry submission, 401 without the admin token, and 200 with the token. Confirm response CSP, HSTS over HTTPS, and frame protections using the actual public response headers.
7. Promote the tested immutable image/revision. Keep the prior image/revision available; application rollback is redeploying that exact prior artifact and rechecking health and inquiry flows.

### Storage Backup and Rollback

There is currently no database, so there is no valid database backup command or restore operation to provide or test. Do not treat process memory as a backup. Before relying on inquiry logging, choose a database/provider, add schema migrations and durable storage, then follow that provider's encrypted snapshot/PITR procedure. Record retention, encryption key custody, restore permissions, and the restore operator. Take a pre-release backup, restore it into an isolated staging database, and verify record counts and access controls. Use backward-compatible expand/migrate/contract changes; keep the prior application artifact and rollback steps documented until the migration is proven reversible or forward-recoverable.

## Maintenance Plan

- **Every pull request:** require the CI workflow in GitHub branch protection, review dependency-audit output, and inspect security-sensitive diffs for routes, auth, headers, validation, and dependency changes.
- **Weekly:** review Dependabot npm and GitHub Actions update proposals and run `npm audit`; apply updates on a branch and rerun `npm run check` and `npm test`.
- **Monthly:** review admin-token custody/rotation, hosting access, TLS and response headers, rate-limit behavior, error/uptime alerts, and access logs for sensitive-data minimization.
- **Before each release:** stage the exact release build, verify inquiry and admin flows, test the rollback artifact, and ensure the database backup is current once durable storage exists.
- **Daily after persistent storage is introduced:** take encrypted backups to a separate access-controlled location; retain according to business/legal policy, alert on failures, and document the exact restore owner/runbook.
- **Quarterly:** perform a restore test, review privileges and external-service permissions, scan Git history for secrets with an approved scanner, and run a scoped OWASP ASVS/API Top 10 review. Use staging for DAST; do not stress or probe production without explicit authorization.
- **On suspected secret exposure:** revoke/rotate the affected credential first, audit use, then clean repository history only with owner approval and coordinated collaborator instructions.