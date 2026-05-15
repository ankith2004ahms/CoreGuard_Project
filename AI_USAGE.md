# AI Usage Disclosure

This document describes how AI tools were used during the development of CoreGuard Risk Review Console.

---

## Tools Used

- **Antigravity (Google DeepMind)** — Used as the primary coding assistant throughout development

---

## What AI Generated

### Scaffolding & Boilerplate
- Initial directory structure and `package.json` configurations
- Express app skeleton (`index.js`, middleware, route registration)
- Vite config and React entry point

### Database Schema
- SQLite schema definition in `db.js` (tables: `risk_events`, `evidence`, `timeline_entries`, `notes`, `audit_log`)
- Foreign key constraints and CHECK constraints for severity/status enum enforcement

### Seed Data
- All 25 seed events in `seed.js`, including realistic supplier names, part numbers, and summaries
- Supporting evidence, timeline, notes, and audit seed records

### API Routes
- All `/api/events` route handlers in `routes/events.js`
- Filtering logic (SQL `WHERE` clause construction)
- Status transition RBAC enforcement map

### Frontend Components
- `EventQueue.jsx` — table, filters, pagination, 30s polling
- `EventDetail.jsx` — tabbed interface, action buttons, notes form, audit table
- `AuthContext.jsx` and `ToastContext.jsx`
- All CSS files (design system, component styles)

### Tests
- Backend: `tests/api.test.js` — 23 integration tests via Supertest
- Frontend: `src/test/components.test.jsx` — 12 component tests via Vitest + Testing Library

---

## What Was Human-Directed

- **Architecture decisions**: Tech stack selection (SQLite vs PostgreSQL, Express vs Fastify, Vite vs Next.js)
- **Product requirements interpretation**: Mapping assessment spec to concrete endpoints and UI flows
- **RBAC policy design**: Which roles can perform which status transitions
- **Immutability policy**: Ensuring audit log and evidence have no mutation routes

---

## Review & Verification

All AI-generated code was reviewed for:
- Correctness of SQL queries (especially JOIN-less approach using separate fetches for detail view)
- RBAC enforcement happening **server-side**, not client-side only
- Audit log append-only guarantee (no DELETE/UPDATE routes for `audit_log`)
- Idempotent seed behavior

---

## Notes on AI-Assisted Development

AI tools significantly accelerated boilerplate generation and test scaffolding. However, critical design decisions — particularly around security (RBAC enforcement location, audit immutability) — required human judgment to ensure correctness beyond what the AI would produce by default.
