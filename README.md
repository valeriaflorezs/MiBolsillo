<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-on-dark.png">
    <img src="public/brand/logo-on-light.png" alt="MiBolsillo" width="360">
  </picture>
</p>

# MiBolsillo

**English** · [Español](README.es.md)

**Personal finance and small-business bookkeeping in one multi-tenant web app.**
Each user can manage several *workspaces* (for example a short-term rental apartment, personal finances or a ride-hailing vehicle), each with its own accounts, categories, budget and team.

**Live app (Railway):** <https://mibolsillo.up.railway.app>

## Features

- **Multi-workspace with role-based access.** Google sign-in (plus username/password for read-only accounts) and three roles enforced on the server: *Admin* (full access), *Viewer* (sees everything, changes nothing) and *Operator* (records expenses and supplies, without access to income, EBITDA or the P&L).
- **Financial dashboard.** Total balance, cash flow, contribution margin, operating EBITDA, budget execution, income vs. expenses and spending by category, filterable by month and by status (paid / pending, collected / receivable).
- **Transactions.** Expenses, income and transfers between accounts (digital wallets, banks, cash, credit cards) with search, filters, pagination, editing, deletion and CSV export.
- **Receipt OCR.** Drop a photo or PDF of an invoice and the app reads the amount, date and vendor, suggests a category and stores the receipt in private object storage (Cloudflare R2). The provider is swappable (Claude or Gemini) and every field stays editable before saving.
- **Debt tracking.** Bank loans and credit cards with balance, amortization schedule, payments and how the borrowed money was used.
- **Short-term rental module.** Properties, a **CAPEX** investment checklist (budgeted vs. actual), recurring fixed costs and an **income statement (P&L)**.
- **Analytics** by day, week, month and year compared with the previous period, payables and receivables, budget by category and a wishlist.
- **Spreadsheet-style batch entry.** Paste from Excel or upload `.xlsx`/`.csv` files.
- **Platform admin panel** (`/admin`): user management, activity log with CSV export and AI usage (OCR requests and tokens).
- **Privacy.** Users can delete a workspace or their whole account, including stored receipts.
- **Responsive design** with light and dark themes.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend and server | Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS |
| Data | PostgreSQL, Prisma 7 (versioned migrations) |
| Auth | Auth.js v5 (Google OAuth + credentials), JWT sessions |
| Files | Cloudflare R2 with presigned URLs |
| AI | Vision OCR behind an `OcrProvider` interface (Claude or Gemini), output validated with zod |
| Quality | Vitest (unit and integration tests), ESLint, `tsc`, `npm audit` |
| Delivery | Docker (standalone Next.js build), GitHub Actions CI, Railway |

## Architecture

```mermaid
flowchart LR
    U["Browser"] -- "HTTPS" --> APP
    subgraph Railway
        APP["Next.js 16 app<br/>Server Components + Server Actions"] -- "Prisma" --> DB[("PostgreSQL")]
    end
    U -- "presigned PUT" --> R2[("Cloudflare R2<br/>private bucket")]
    APP -- "reads receipt" --> R2
    APP -- "OCR request" --> AI["OCR provider<br/>(Claude / Gemini)"]
```

Key design decisions (details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), in Spanish):

- **Multi-tenancy:** one database with a `workspaceId` on every business table; every query goes through a server-side workspace guard (`requireWorkspace()`).
- **Layering:** `app/` only composes UI and calls `modules/*`; `modules/*` is the only layer that talks to Prisma; `lib/` holds pure, framework-free logic such as the P&L builder, loan and card calculations.
- **RBAC on the server:** the UI hides what a role cannot do, but permissions are checked in Server Actions and queries.
- **Money:** `Decimal(14,2)` amounts, always positive, with the sign given by the transaction type. Accrual date and cash date are stored separately to support paid vs. pending views.
- **Uploads bypass the app server:** the browser uploads receipts straight to R2 with a presigned URL; reads use short-lived signed URLs after an ownership check.

## Quality and delivery

- **22 test files** (Vitest) covering finance calculations, RBAC, credentials, CSV parsing, batch import and workspace isolation, including integration tests against a real PostgreSQL database.
- **CI on every pull request** (GitHub Actions): Prisma schema validation, migrations applied to a fresh Postgres, `npm audit`, lint, type check, tests and production build.
- **Deployment:** Railway builds the `Dockerfile` on each push, waits for CI, runs `prisma migrate deploy` on startup and exposes `/api/health`.
- A pre-release security review is documented in [`docs/seguridad-gate.md`](docs/seguridad-gate.md).

## Getting started

```bash
cp .env.example .env          # fill in DATABASE_URL, AUTH_SECRET, Google credentials…
npm install
npx prisma migrate dev        # create the tables
npx tsx scripts/demo-seed.ts  # (optional) sample data
npm run dev                   # http://localhost:3000
```

Quality checks: `npm run lint && npm run typecheck && npm test` (integration tests use `DATABASE_URL`).

Receipt storage and OCR are optional; see [`docs/comprobantes-ocr.md`](docs/comprobantes-ocr.md). Never commit secrets: environment variables are listed in [`.env.example`](.env.example).

## Documentation

| Document | Content |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Architecture, folder structure, deployment and roadmap |
| [`docs/manual-usuario.md`](docs/manual-usuario.md) | User guide (with screenshots) |
| [`docs/manual-sistema.md`](docs/manual-sistema.md) | System manual: setup, variables, routes, operations |
| [`docs/seguridad-gate.md`](docs/seguridad-gate.md) | Security controls and pre-release review |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design direction and tokens |

Documentation is written in Spanish.

## Author

**Valeria Florez Sarmiento** · [GitHub](https://github.com/valeriaflorezs)
