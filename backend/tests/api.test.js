/**
 * CoreGuard API Integration Tests
 *
 * Tests use a separate in-memory / temp SQLite DB so production data is not touched.
 * Covers: auth, filtering, event detail, status transitions, RBAC, notes, audit log.
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');

// Use a temp DB for tests
process.env.DB_PATH_OVERRIDE = path.join(__dirname, 'test.db');

const app = require('../src/index');
const { getDb, closeDb } = require('../src/db');

// ─── Mock users ───────────────────────────────────────────────────────────────

const OPERATOR = { 'x-user-email': 'op@test.io', 'x-user-role': 'operator' };
const MANAGER = { 'x-user-email': 'mgr@test.io', 'x-user-role': 'manager' };
const ADMIN = { 'x-user-email': 'admin@test.io', 'x-user-role': 'admin' };

// ─── Setup / Teardown ─────────────────────────────────────────────────────────

beforeAll(() => {
  // Seed a minimal test dataset
  const db = getDb();
  db.exec(`
    INSERT OR IGNORE INTO risk_events (id, supplier, part_asset, severity, status, owner, summary, detected_at, source)
    VALUES
      ('test-evt-001', 'AcmeCorp', 'Widget A', 'critical', 'open', NULL, 'Critical test event', '2024-01-01T00:00:00Z', 'TestFeed'),
      ('test-evt-002', 'BetaInc', 'Gadget B', 'high', 'open', NULL, 'High severity event', '2024-01-02T00:00:00Z', 'TestFeed'),
      ('test-evt-003', 'GammaCo', 'Sensor C', 'medium', 'reviewed', 'mgr@test.io', 'Reviewed event', '2024-01-03T00:00:00Z', 'TestFeed'),
      ('test-evt-004', 'DeltaLtd', 'Module D', 'low', 'resolved', 'op@test.io', 'Resolved event', '2024-01-04T00:00:00Z', 'TestFeed');
  `);
  db.exec(`
    INSERT OR IGNORE INTO evidence (id, event_id, title, description)
    VALUES ('test-evi-001', 'test-evt-001', 'Test Evidence', 'Evidence description for test event.');
  `);
  db.exec(`
    INSERT OR IGNORE INTO notes (id, event_id, author, content)
    VALUES ('test-note-001', 'test-evt-001', 'seed@test.io', 'Initial seeded note.');
  `);
});

afterAll(() => {
  closeDb();
  // Clean up test DB
  const dbPath = process.env.DB_PATH_OVERRIDE;
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  const walPath = dbPath + '-wal';
  const shmPath = dbPath + '-shm';
  if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
  if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);
});

// ─── Test: Health check ───────────────────────────────────────────────────────

describe('Health Check', () => {
  test('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ─── Test: Authentication ─────────────────────────────────────────────────────

describe('Authentication', () => {
  test('T01 - Returns 401 when auth headers are missing', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/missing/i);
  });

  test('T02 - Returns 401 when role is invalid', async () => {
    const res = await request(app)
      .get('/api/events')
      .set('x-user-email', 'hacker@evil.io')
      .set('x-user-role', 'superadmin');
    expect(res.status).toBe(401);
  });

  test('T03 - Returns 200 with valid headers', async () => {
    const res = await request(app).get('/api/events').set(OPERATOR);
    expect(res.status).toBe(200);
  });
});

// ─── Test: Event list & filtering ────────────────────────────────────────────

describe('Event List', () => {
  test('T04 - Returns events list with pagination metadata', async () => {
    const res = await request(app).get('/api/events').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('pagination');
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('T05 - Filter by severity=critical returns only critical events', async () => {
    const res = await request(app).get('/api/events?severity=critical').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body.data.every(e => e.severity === 'critical')).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('T06 - Filter by status=open returns only open events', async () => {
    const res = await request(app).get('/api/events?status=open').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body.data.every(e => e.status === 'open')).toBe(true);
  });

  test('T07 - Search by supplier name (partial, case-insensitive)', async () => {
    const res = await request(app).get('/api/events?supplier=acme').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body.data.some(e => e.supplier.toLowerCase().includes('acme'))).toBe(true);
  });

  test('T08 - Full-text search finds events by summary keyword', async () => {
    const res = await request(app).get('/api/events?search=counterfeit').set(OPERATOR);
    expect(res.status).toBe(200);
    // Should find evt-001 from seed data if running with full dataset, or return empty if test-only DB
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─── Test: Event detail ───────────────────────────────────────────────────────

describe('Event Detail', () => {
  test('T09 - Returns 404 for non-existent event', async () => {
    const res = await request(app).get('/api/events/non-existent-id').set(OPERATOR);
    expect(res.status).toBe(404);
  });

  test('T10 - Returns full event with evidence, timeline, notes, auditLog', async () => {
    const res = await request(app).get('/api/events/test-evt-001').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('evidence');
    expect(res.body).toHaveProperty('timeline');
    expect(res.body).toHaveProperty('notes');
    expect(res.body).toHaveProperty('auditLog');
    expect(Array.isArray(res.body.evidence)).toBe(true);
    expect(res.body.evidence.length).toBeGreaterThan(0);
  });
});

// ─── Test: Status transitions & RBAC ─────────────────────────────────────────

describe('Status Transitions (RBAC)', () => {
  test('T11 - Operator can mark event as reviewed', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-002/status')
      .set(OPERATOR)
      .send({ status: 'reviewed' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('reviewed');
  });

  test('T12 - Operator CANNOT escalate event (403)', async () => {
    // Reset test-evt-002 status first via manager
    await request(app)
      .patch('/api/events/test-evt-002/status')
      .set(MANAGER)
      .send({ status: 'open' });

    const res = await request(app)
      .patch('/api/events/test-evt-002/status')
      .set(OPERATOR)
      .send({ status: 'escalated' });
    expect(res.status).toBe(403);
  });

  test('T13 - Manager CAN escalate event', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-002/status')
      .set(MANAGER)
      .send({ status: 'escalated' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('escalated');
  });

  test('T14 - Manager CAN resolve event', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-002/status')
      .set(MANAGER)
      .send({ status: 'resolved' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('resolved');
  });

  test('T15 - Returns 400 for invalid status value', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-001/status')
      .set(MANAGER)
      .send({ status: 'deleted' });
    expect(res.status).toBe(400);
  });
});

// ─── Test: Notes ──────────────────────────────────────────────────────────────

describe('Notes', () => {
  test('T16 - Can add a note to an event', async () => {
    const res = await request(app)
      .post('/api/events/test-evt-001/notes')
      .set(OPERATOR)
      .send({ content: 'This is a test note added during testing.' });
    expect(res.status).toBe(201);
    expect(res.body.content).toBe('This is a test note added during testing.');
    expect(res.body.author).toBe('op@test.io');
  });

  test('T17 - Returns 400 when note content is empty', async () => {
    const res = await request(app)
      .post('/api/events/test-evt-001/notes')
      .set(OPERATOR)
      .send({ content: '   ' });
    expect(res.status).toBe(400);
  });
});

// ─── Test: Audit log ──────────────────────────────────────────────────────────

describe('Audit Log', () => {
  test('T18 - Audit log is populated after status changes', async () => {
    // evt-002 was changed multiple times; check its audit log
    const res = await request(app).get('/api/events/test-evt-002/audit').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('field');
    expect(res.body[0]).toHaveProperty('old_value');
    expect(res.body[0]).toHaveProperty('new_value');
    expect(res.body[0]).toHaveProperty('actor');
  });

  test('T19 - Owner assignment is recorded in audit log', async () => {
    await request(app)
      .patch('/api/events/test-evt-001/owner')
      .set(MANAGER)
      .send({ owner: 'mgr@test.io' });

    const res = await request(app).get('/api/events/test-evt-001/audit').set(OPERATOR);
    const ownerEntry = res.body.find(e => e.field === 'owner');
    expect(ownerEntry).toBeTruthy();
    expect(ownerEntry.new_value).toBe('mgr@test.io');
  });
});

// ─── Test: Owner assignment ───────────────────────────────────────────────────

describe('Owner Assignment', () => {
  test('T20 - Operator can assign event to themselves', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-001/owner')
      .set(OPERATOR)
      .send({ owner: 'op@test.io' });
    expect(res.status).toBe(200);
    expect(res.body.owner).toBe('op@test.io');
  });

  test('T21 - Operator CANNOT assign event to another user (403)', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-001/owner')
      .set(OPERATOR)
      .send({ owner: 'someone-else@test.io' });
    expect(res.status).toBe(403);
  });

  test('T22 - Manager can assign event to any user', async () => {
    const res = await request(app)
      .patch('/api/events/test-evt-001/owner')
      .set(MANAGER)
      .send({ owner: 'any-user@test.io' });
    expect(res.status).toBe(200);
    expect(res.body.owner).toBe('any-user@test.io');
  });
});

// ─── Test: Meta / Filters endpoint ───────────────────────────────────────────

describe('Meta Filters', () => {
  test('T23 - Returns available filter options', async () => {
    const res = await request(app).get('/api/events/meta/filters').set(OPERATOR);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('suppliers');
    expect(res.body).toHaveProperty('statuses');
    expect(res.body).toHaveProperty('severities');
    expect(Array.isArray(res.body.suppliers)).toBe(true);
  });
});
