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
│   ├── storage/
│   │   └── inquiryStore.ts           # In-memory inquiry store with random reference IDs
│   └── types/
│       └── backend.ts                # Backend TypeScript interfaces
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
├── CNAME                             # Custom domain record (manyaenterprise.in)
├── Dockerfile                        # Multi-stage production container build (Node 20 Alpine)
├── .dockerignore
├── .env.example                      # Environment variable template
├── index.html                        # HTML shell with SEO, OpenGraph, Twitter Card & Schema.org JSON-LD
├── package.json                      # Build, lint, dev, and production start scripts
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
| `npm run build:server` | Bundle only the backend into `server.js` |
| `npm run build:standalone` | Create a standalone, self-contained HTML build |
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
| `ADMIN_API_TOKEN` | No | Secret Bearer token to unlock `GET /api/inquiries` and `GET /api/inquiries/stats`. If left empty, these admin read endpoints stay disabled. |

---

## Deployment Options

### 1. Node.js Server (Render, Railway, VPS, cPanel Node)
```bash
npm ci
npm run build
NODE_ENV=production PORT=3000 npm start
```
Health check endpoint: `GET /api/health`

### 2. Docker / Cloud Run
```bash
docker build -t manya-enterprise .
docker run -p 3000:3000 -e NODE_ENV=production -e ADMIN_API_TOKEN="your-secret" manya-enterprise
```

### 3. Static Frontend Only (Netlify / Cloudflare Pages / GitHub Pages)
Run `npm run build:client` and publish the `dist/` folder. The `/api/inquiries` backend logging endpoint requires the Node server; direct Mail App, Gmail, Outlook, and WhatsApp inquiry dispatch work in the browser.

### Custom Domain (`manyaenterprise.in`)
The root `CNAME` file is configured for `manyaenterprise.in`. Point DNS records to your hosting provider and enable HTTPS.
