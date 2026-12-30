# Manya Enterprise — Corporate Website (`www.manyaenterprise.in`)

Full-stack corporate website and inquiry portal for **Manya Enterprise** (Vadodara, Gujarat) — supplying Effluent Treatment Plant (ETP) setup, treatment chemicals, Bectofine bio-culture, chlorination assemblies, air diffuser systems, and trained operations manpower.

---

## Project Structure

```text
├── server.ts                         # Express entry point (dev Vite middleware + prod static server + security headers)
├── server/                           # Backend API modules
│   ├── routes/
│   │   ├── api.ts                    # Master router mounted under /api
│   │   ├── health.ts                 # GET /api/health
│   │   ├── company.ts                # GET /api/company
│   │   ├── services.ts               # GET /api/services, GET /api/services/:id
│   │   └── inquiries.ts              # POST /api/inquiries (rate-limited), protected GET endpoints
│   ├── db/
│   │   └── pool.ts                   # Bounded PostgreSQL pool with verified production TLS
│   ├── storage/
│   │   └── inquiryStore.ts           # Parameterized PostgreSQL repository
│   └── types/
│       └── backend.ts                # Backend TypeScript interfaces
├── migrations/                       # Versioned PostgreSQL schema migrations
├── scripts/                           # Migration, admin bootstrap, backup/purge operations
│
├── src/                              # React 19 + TypeScript + Tailwind v4 frontend
│   ├── main.tsx                      # React entry point
│   ├── App.tsx                       # Client-side router & layout shell
│   ├── index.css                     # Tailwind v4 theme palette & base typography
│   ├── types.ts                      # Shared frontend/backend types
│   ├── api/
│   │   └── client.ts                 # Fetch wrapper for /api endpoints
│   ├── data/
│   │   ├── companyData.ts            # Shared company details, services, industries, clients, gallery metadata
│   │   └── mediaAssets.ts            # Client-only imports for generated industrial photography
│   ├── utils/
│   │   ├── security.ts               # Sanitization, email/phone validation, URL check, rate limit helper
│   │   └── inquiryMailer.ts          # Mailto, Gmail, Outlook, and WhatsApp dispatch builders
│   ├── assets/images/                # Optimized generated industrial photography
│   └── components/
│       ├── Navbar.tsx                # Top navigation with logo & Request Quote action
│       ├── Footer.tsx                # Corporate footer with contacts, GSTIN, WhatsApp link
│       ├── FieldGallery.tsx          # Auto-scrolling real field photo strip, video, and lightbox
│       ├── InquiryForm.tsx           # Validated quotation form (dual sales mailboxes + WhatsApp)
│       ├── InquiryModal.tsx          # Quick quote modal dialog
│       └── pages/
│           ├── HomePage.tsx
│           ├── AboutPage.tsx
│           ├── ServicesPage.tsx
│           ├── IndustriesPage.tsx
│           └── ContactPage.tsx
│
├── public/
│   ├── assets/aistudio/              # Logo, uploaded field photos & aeration tank video
│   ├── robots.txt                    # Search engine crawl rules
│   └── sitemap.xml                   # XML sitemap for www.manyaenterprise.in
│
├── Dockerfile                        # Multi-stage production container build (Node 24 Alpine)
├── .dockerignore
├── .env.example                      # Environment variable template
├── index.html                        # HTML shell with SEO, OpenGraph, Twitter Card & Schema.org JSON-LD
├── package.json                      # Build, lint, dev, and production start scripts
├── SECURITY_AUDIT.md
├── tsconfig.json
└── vite.config.ts
```

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the full-stack development server on port `3000` |
| `npm run build` | Build the frontend (`dist/`) and bundle the backend (`server.js`) |
| `npm run build:client` | Build only the frontend into `dist/` |
| `npm run verify:pages-build` | Verify built Pages HTML, hashed JS/CSS, CNAME, and required media |
| `npm run build:server` | Bundle only the backend into `server.js` |
| `npm run build:standalone` | Create a standalone, self-contained HTML build |
| `npm run db:migrate` | Apply ordered PostgreSQL migrations with an advisory lock |
| `npm run admin:user -- create <email> [admin|viewer]` | Create an admin account using masked interactive password entry |
| `npm run admin:user -- reset <email>` | Reset password and invalidate that account's sessions |
| `npm run db:purge-inquiries` | Dry-run inquiry retention purge; requires explicit `--confirm` to delete |
| `npm test` | Build regular/standalone artifacts and run PostgreSQL-backed security/API integration tests |
| `npm run start` | Run the production server (`node server.js`) |
| `npm run preview` | Preview the Vite build locally |
| `npm run typecheck` / `npm run lint` | Run the TypeScript type check |
| `npm run check` | Run type checking and a full production build |
| `npm run clean` | Remove `dist/` and `server.js` |

---

## Environment Variables

Copy `.env.example` to `.env` when running outside managed hosting:

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | HTTP port (default `3000`) |
| `NODE_ENV` | No | Set to `production` for production deployments |
| `DATABASE_URL` | Production required | PostgreSQL app-role connection string; server-only secret. |
| `DATABASE_MIGRATION_URL` | Operator job | Optional separate privileged URL for migrations and admin bootstrap. |
| `DATABASE_CA_CERT` | Provider-dependent | PEM CA certificate for private PostgreSQL TLS; production validates certificates. |
| `APP_SECRET` | Production required | At least 32 random bytes; stable across replicas/restarts, never sent to client. |
| `TRUST_PROXY_HOPS` | No | Number of trusted reverse-proxy hops (default `0`). Set only when direct access to the app server is restricted to those proxies. |
| `INQUIRY_RETENTION_DAYS` | Purge command only | Explicit policy from 30 to 3650 days; no automatic deletion is enabled. |

---

## Deployment Options

### 1. Node.js Server (provider must support Node 24 and PostgreSQL)
```bash
npm ci
npm run db:migrate
npm run admin:user -- create admin@example.com admin
npm run build
NODE_ENV=production npm start
```
Inject `DATABASE_URL`, `APP_SECRET`, and `PORT` using the host's secret manager. Health check endpoint: `GET /api/health`.

### 2. Docker / Cloud Run
```bash
docker build -t manya-enterprise .
docker run -p 3000:3000 -e NODE_ENV=production -e PORT=3000 manya-enterprise
```
Inject `DATABASE_URL` and `APP_SECRET` through the platform's secret mechanism; do not put values in shell history or image layers.

### 3. GitHub Pages (Static Frontend)
Push to `main` to run `.github/workflows/pages.yml`, which builds the Vite production site, verifies its output, and deploys `dist/` with GitHub Pages. Vite uses relative asset URLs so the same build works under `/manya_enterprise/` and on the custom-domain root. The workflow publishes `www.manyaenterprise.in` in `CNAME`; the `www` DNS CNAME must target `krishmistry.github.io`, and apex DNS should redirect to `www`.

GitHub Pages serves only the public frontend. PostgreSQL inquiry persistence and the `/#admin` dashboard require the Node server and database and are not available on Pages. The public inquiry form retains its direct Mail App/Gmail/Outlook/WhatsApp fallback when `/api/inquiries` is missing. Do not treat a Pages form fallback as durable server-side inquiry storage.

### 4. Other Static Hosts (Netlify / Cloudflare Pages)
Run `npm run build:client` and publish the `dist/` folder. The `/api/inquiries` backend logging endpoint requires the Node server; direct Mail App, Gmail, Outlook, and WhatsApp inquiry dispatch work in the browser.
Configure the hosting provider to send HTTPS and equivalent security response headers; the HTML policy alone cannot set HSTS or frame-ancestor controls.

### Admin
Open `/#admin` for the hidden inquiry administration page. Account creation/reset is operator-only; see [ADMIN_GUIDE.md](ADMIN_GUIDE.md). The UI uses server-managed HttpOnly sessions and CSRF verification; no credential is stored in browser local storage.

### Documentation
See [DATABASE_SETUP.md](DATABASE_SETUP.md), [DEPLOYMENT.md](DEPLOYMENT.md), [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md), [MONITORING.md](MONITORING.md), [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md), [ADMIN_GUIDE.md](ADMIN_GUIDE.md), [SECURITY_MAINTENANCE.md](SECURITY_MAINTENANCE.md), and [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

### Checks
Run `npm run check` for typechecking and the production build. Run `npm test` for the local HTTP security regression suite and production build.

### Custom Domain (`manyaenterprise.in`)
Point DNS records to your hosting provider and enable HTTPS.
