const express = require('express');
const { getDb } = require('../db');
const { requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('../utils/uuid');

const router = express.Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Append an audit log entry when a field changes.
 */
function appendAudit(db, eventId, actor, field, oldValue, newValue) {
  db.prepare(`
    INSERT INTO audit_log (id, event_id, actor, field, old_value, new_value)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), eventId, actor, field, String(oldValue ?? ''), String(newValue ?? ''));
}

/**
 * Append a timeline entry.
 */
function appendTimeline(db, eventId, actor, action, detail) {
  db.prepare(`
    INSERT INTO timeline_entries (id, event_id, actor, action, detail)
    VALUES (?, ?, ?, ?, ?)
  `).run(uuidv4(), eventId, actor, action, detail || null);
}

// ─── GET /api/events ─────────────────────────────────────────────────────────

/**
 * List all events with optional filtering and search.
 * Query params:
 *   severity   - filter by severity (critical|high|medium|low)
 *   status     - filter by status (open|reviewed|escalated|ignored|resolved)
 *   supplier   - filter by supplier name (partial, case-insensitive)
 *   search     - full-text search on supplier, part_asset, summary
 *   sort       - field to sort by (detected_at|severity|status) [default: detected_at]
 *   order      - asc|desc [default: desc]
 *   page       - page number (1-indexed) [default: 1]
 *   limit      - page size [default: 20, max: 100]
 */
router.get('/', (req, res) => {
  const db = getDb();
  const {
    severity,
    status,
    supplier,
    search,
    sort = 'detected_at',
    order = 'desc',
    page = 1,
    limit = 20,
  } = req.query;

  const VALID_SORTS = ['detected_at', 'severity', 'status', 'supplier', 'created_at'];
  const VALID_ORDERS = ['asc', 'desc'];
  const SEVERITY_ORDER = "CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END";

  const sortField = VALID_SORTS.includes(sort) ? sort : 'detected_at';
  const orderDir = VALID_ORDERS.includes(order.toLowerCase()) ? order.toUpperCase() : 'DESC';
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  const params = [];

  if (severity) {
    conditions.push('severity = ?');
    params.push(severity.toLowerCase());
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status.toLowerCase());
  }
  if (supplier) {
    conditions.push('LOWER(supplier) LIKE ?');
    params.push(`%${supplier.toLowerCase()}%`);
  }
  if (search) {
    conditions.push('(LOWER(supplier) LIKE ? OR LOWER(part_asset) LIKE ? OR LOWER(summary) LIKE ?)');
    const term = `%${search.toLowerCase()}%`;
    params.push(term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderClause = sortField === 'severity'
    ? `${SEVERITY_ORDER} ${orderDir}`
    : `${sortField} ${orderDir}`;

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM risk_events ${where}`).get(...params).cnt;
  const events = db.prepare(`
    SELECT * FROM risk_events ${where}
    ORDER BY ${orderClause}
    LIMIT ? OFFSET ?
  `).all(...params, limitNum, offset);

  res.json({
    data: events,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// ─── GET /api/events/:id ──────────────────────────────────────────────────────

router.get('/:id', (req, res) => {
  const db = getDb();
  const event = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  const evidence = db.prepare('SELECT * FROM evidence WHERE event_id = ? ORDER BY created_at ASC').all(req.params.id);
  const timeline = db.prepare('SELECT * FROM timeline_entries WHERE event_id = ? ORDER BY occurred_at ASC').all(req.params.id);
  const notes = db.prepare('SELECT * FROM notes WHERE event_id = ? ORDER BY created_at ASC').all(req.params.id);
  const auditLog = db.prepare('SELECT * FROM audit_log WHERE event_id = ? ORDER BY changed_at ASC').all(req.params.id);

  res.json({ ...event, evidence, timeline, notes, auditLog });
});

// ─── PATCH /api/events/:id/status ────────────────────────────────────────────

const STATUS_TRANSITIONS = {
  operator: ['reviewed', 'ignored'],
  manager: ['reviewed', 'ignored', 'escalated', 'resolved'],
  admin: ['reviewed', 'ignored', 'escalated', 'resolved', 'open'],
};

router.patch('/:id/status', (req, res) => {
  const db = getDb();
  const { status } = req.body;
  const { email, role } = req.user;

  if (!status) return res.status(400).json({ error: 'Missing "status" in request body.' });

  const VALID_STATUSES = ['open', 'reviewed', 'escalated', 'ignored', 'resolved'];
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status "${status}".` });
  }

  const allowed = STATUS_TRANSITIONS[role] || [];
  if (!allowed.includes(status)) {
    return res.status(403).json({
      error: `Role "${role}" cannot set status to "${status}". Allowed: ${allowed.join(', ')}`,
    });
  }

  const event = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  if (event.status === status) {
    return res.status(400).json({ error: `Event is already in status "${status}".` });
  }

  const update = db.transaction(() => {
    db.prepare('UPDATE risk_events SET status = ? WHERE id = ?').run(status, event.id);
    appendAudit(db, event.id, email, 'status', event.status, status);
    appendTimeline(db, event.id, email, 'status_changed', `Status changed from ${event.status} to ${status}.`);
  });

  update();

  const updated = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(event.id);
  res.json(updated);
});

// ─── PATCH /api/events/:id/owner ─────────────────────────────────────────────

router.patch('/:id/owner', (req, res) => {
  const db = getDb();
  const { owner } = req.body;
  const { email, role } = req.user;

  // operators can assign to themselves or unassign; managers can assign to anyone
  if (role === 'operator' && owner !== email && owner !== null && owner !== '') {
    return res.status(403).json({ error: 'Operators can only assign events to themselves.' });
  }

  const event = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  const newOwner = owner || null;

  const update = db.transaction(() => {
    db.prepare('UPDATE risk_events SET owner = ? WHERE id = ?').run(newOwner, event.id);
    appendAudit(db, event.id, email, 'owner', event.owner, newOwner);
    appendTimeline(db, event.id, email, 'owner_changed',
      newOwner ? `Assigned to ${newOwner}.` : 'Owner removed.');
  });

  update();

  const updated = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(event.id);
  res.json(updated);
});

// ─── POST /api/events/:id/notes ──────────────────────────────────────────────

router.post('/:id/notes', (req, res) => {
  const db = getDb();
  const { content } = req.body;
  const { email } = req.user;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Note content cannot be empty.' });
  }

  const event = db.prepare('SELECT * FROM risk_events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  const id = uuidv4();
  db.prepare(`
    INSERT INTO notes (id, event_id, author, content)
    VALUES (?, ?, ?, ?)
  `).run(id, event.id, email, content.trim());

  appendTimeline(db, event.id, email, 'note_added', 'Internal note added.');

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
  res.status(201).json(note);
});

// ─── GET /api/events/:id/audit ───────────────────────────────────────────────

router.get('/:id/audit', (req, res) => {
  const db = getDb();
  const event = db.prepare('SELECT id FROM risk_events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });

  const log = db.prepare('SELECT * FROM audit_log WHERE event_id = ? ORDER BY changed_at ASC').all(req.params.id);
  res.json(log);
});

// ─── GET /api/events/meta/filters ────────────────────────────────────────────

router.get('/meta/filters', (req, res) => {
  const db = getDb();
  const suppliers = db.prepare('SELECT DISTINCT supplier FROM risk_events ORDER BY supplier ASC').all().map(r => r.supplier);
  const statuses = ['open', 'reviewed', 'escalated', 'ignored', 'resolved'];
  const severities = ['critical', 'high', 'medium', 'low'];
  res.json({ suppliers, statuses, severities });
});

module.exports = router;
