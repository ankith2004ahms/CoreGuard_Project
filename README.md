# CoreGuard Risk Review Console

A full-stack web application for security operators to review, investigate, and resolve supply-chain risk events — with full audit trail, RBAC enforcement, and immutable evidence.

---

## Architecture

```
coreguard/
├── backend/          # Node.js + Express REST API (SQLite via better-sqlite3)
│   ├── src/
│   │   ├── index.js          # App entry point
│   │   ├── db.js             # SQLite schema & connection
│   │   ├── seed.js           # Deterministic seed / --reset
│   │   ├── middleware/
│   │   │   └── auth.js       # Mock JWT → RBAC enforcement
│   │   ├── routes/
│   │   │   └── events.js     # All /api/events/* endpoints
│   │   └── utils/uuid.js
│   └── tests/
│       └── api.test.js       # 23 supertest integration tests
└── frontend/         # Vite + React SPA
    ├── src/
    │   ├── App.jsx
    │   ├── api/client.js     # API hook (injects auth headers)
    │   ├── context/          # AuthContext, ToastContext
    │   ├── components/       # Layout, topbar, role switcher
    │   ├── pages/
    │   │   ├── EventQueue.jsx   # Queue with filter/search/sort/pagination
    │   │   └── EventDetail.jsx  # Detail with actions, notes, audit log, evidence
    │   └── test/
    │       └── components.test.jsx  # 12 Vitest tests
    └── public/
```

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Backend API | Node.js + Express | Lightweight, fast, excellent ecosystem |
| Database | SQLite (better-sqlite3) | Zero-config, durable, WAL mode, easy reset |
| Auth | Mock header-based RBAC | Backend-enforced; swap for JWT in production |
| Frontend | React 18 + Vite | Fast HMR, component model, great DX |
| Routing | React Router v6 | Industry standard |
| Testing (BE) | Jest + Supertest | Integration tests with real HTTP |
| Testing (FE) | Vitest + Testing Library | Component tests with DOM simulation |

---

## Prerequisites

- **Node.js 18+** — Install from [nodejs.org](https://nodejs.org)
- **npm 9+** (bundled with Node)

---

## Quick Start

### 1. Install dependencies

```powershell
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Seed the database

```powershell
cd backend
npm run seed
# To reset and re-seed:
npm run seed:reset
```

### 3. Start backend (port 3001)

```powershell
cd backend
npm run dev
```

### 4. Start frontend (port 5173)

```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173**

---

## API Endpoints

All endpoints require `X-User-Email` and `X-User-Role` headers.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/events` | List events (filter, search, sort, paginate) |
| `GET` | `/api/events/meta/filters` | Available filter options |
| `GET` | `/api/events/:id` | Full event detail (evidence, timeline, notes, audit) |
| `PATCH` | `/api/events/:id/status` | Update event status (RBAC enforced) |
| `PATCH` | `/api/events/:id/owner` | Assign/update owner |
| `POST` | `/api/events/:id/notes` | Add internal note |
| `GET` | `/api/events/:id/audit` | Immutable audit log |

### RBAC Matrix

| Action | operator | manager | admin |
|--------|----------|---------|-------|
| View events | ✓ | ✓ | ✓ |
| Mark reviewed | ✓ | ✓ | ✓ |
| Mark ignored | ✓ | ✓ | ✓ |
| Escalate | ✗ | ✓ | ✓ |
| Resolve | ✗ | ✓ | ✓ |
| Assign to self | ✓ | ✓ | ✓ |
| Assign to others | ✗ | ✓ | ✓ |
| Add notes | ✓ | ✓ | ✓ |

---

## Running Tests

```powershell
# Backend (23 integration tests)
cd backend
npm test

# Frontend (12 component tests)
cd frontend
npm test
```

---

## Design Decisions

### Why SQLite?
Zero infrastructure dependency for this assessment scope. Sync WAL writes are fast enough; swap to PostgreSQL for production.

### Why header-based auth?
Allows easy role-switching in the UI for assessors. In production, replace `authMiddleware` with JWT verification (`jsonwebtoken.verify()`).

### Immutable audit log
The `audit_log` table has no `UPDATE` or `DELETE` route exposed anywhere. Every field mutation appends a row — read-only endpoint only.

### Evidence immutability
Evidence is seeded and read-only. No `POST /evidence` or `DELETE` endpoints exist by design.

### Deterministic seed
`seed.js` uses a fixed `EVENTS` array. `--reset` truncates all tables in FK order and re-seeds. Idempotent without `--reset`.

---

## Seed Data Overview

25 risk events across:
- **Suppliers**: Apex Semiconductors, NovaTech Logistics, GlobalMfg Corp, PrimeParts Inc, FastChain Ltd, SecureLink Systems, IronCore Metals, DataVault Corp, ClearPath Analytics
- **Severities**: 8 critical, 7 high, 6 medium, 4 low
- **Statuses**: 13 open, 5 reviewed, 4 escalated, 2 ignored, 3 resolved
- **Sources**: NIS2 Alert Feed, CVE Feed, SIEM, Internal Telemetry, Vendor Risk Scanner, Supplier Audit, QA Inspection, Lab Analysis, Compliance Scanner, Monitoring, Customs API, Field Incident Report

---

## AI Usage Disclosure

See [AI_USAGE.md](./AI_USAGE.md).
