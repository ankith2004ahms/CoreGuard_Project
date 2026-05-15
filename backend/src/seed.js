/**
 * Deterministic seed data for CoreGuard Risk Review Console.
 * Running with --reset clears all user-defined state and re-seeds.
 * The data is fixed — same output every time.
 */

const { getDb, closeDb } = require('./db');
const path = require('path');

const RESET = process.argv.includes('--reset');

// ─── Deterministic seed data ──────────────────────────────────────────────────

const EVENTS = [
  {
    id: 'evt-001',
    supplier: 'Apex Semiconductors',
    part_asset: 'AS-7740 Microcontroller',
    severity: 'critical',
    status: 'open',
    owner: null,
    summary: 'Counterfeit microcontrollers detected in Q2 shipment — authentication codes fail verification.',
    detected_at: '2024-03-01T08:15:00Z',
    source: 'NIS2 Alert Feed',
  },
  {
    id: 'evt-002',
    supplier: 'NovaTech Logistics',
    part_asset: 'Shipment #NT-29841',
    severity: 'high',
    status: 'reviewed',
    owner: 'alice@coreguard.io',
    summary: 'GPS tracking anomaly: shipment diverted via unregistered warehouse in Rotterdam.',
    detected_at: '2024-03-02T11:30:00Z',
    source: 'Internal Telemetry',
  },
  {
    id: 'evt-003',
    supplier: 'GlobalMfg Corp',
    part_asset: 'PCB Assembly Line 3',
    severity: 'high',
    status: 'escalated',
    owner: 'bob@coreguard.io',
    summary: 'Unauthorized firmware version found on 3 of 12 units sampled. SHA mismatch confirmed.',
    detected_at: '2024-03-03T14:00:00Z',
    source: 'Vendor Risk Scanner',
  },
  {
    id: 'evt-004',
    supplier: 'PrimeParts Inc',
    part_asset: 'PP-2200 Capacitor',
    severity: 'medium',
    status: 'open',
    owner: null,
    summary: 'Supplier audit reveals undisclosed sub-contractor with lapsed ISO certification.',
    detected_at: '2024-03-04T09:00:00Z',
    source: 'Supplier Audit',
  },
  {
    id: 'evt-005',
    supplier: 'FastChain Ltd',
    part_asset: 'FC-810 Power Module',
    severity: 'low',
    status: 'ignored',
    owner: 'alice@coreguard.io',
    summary: 'Minor packaging label discrepancy; no functional impact confirmed.',
    detected_at: '2024-03-05T10:20:00Z',
    source: 'QA Inspection',
  },
  {
    id: 'evt-006',
    supplier: 'Apex Semiconductors',
    part_asset: 'AS-9900 DSP Chip',
    severity: 'critical',
    status: 'resolved',
    owner: 'manager@coreguard.io',
    summary: 'Supply chain breach: third-party inserting malicious die into DSP chips. Recalled.',
    detected_at: '2024-03-06T06:00:00Z',
    source: 'NIS2 Alert Feed',
  },
  {
    id: 'evt-007',
    supplier: 'SecureLink Systems',
    part_asset: 'SL-VPN Appliance v3',
    severity: 'critical',
    status: 'open',
    owner: null,
    summary: 'CVE-2024-1337: unauthenticated RCE vulnerability in bundled VPN firmware.',
    detected_at: '2024-03-07T16:45:00Z',
    source: 'CVE Feed',
  },
  {
    id: 'evt-008',
    supplier: 'IronCore Metals',
    part_asset: 'IC-Steel Batch #4421',
    severity: 'medium',
    status: 'reviewed',
    owner: 'bob@coreguard.io',
    summary: 'Material composition tests show 12% variance from spec. Potential structural risk.',
    detected_at: '2024-03-08T13:15:00Z',
    source: 'Lab Analysis',
  },
  {
    id: 'evt-009',
    supplier: 'NovaTech Logistics',
    part_asset: 'Shipment #NT-30100',
    severity: 'low',
    status: 'open',
    owner: null,
    summary: 'Customs hold for 48h: documentation mismatch on country of origin declaration.',
    detected_at: '2024-03-09T08:00:00Z',
    source: 'Customs API',
  },
  {
    id: 'evt-010',
    supplier: 'DataVault Corp',
    part_asset: 'DV-EncryptionKey Service',
    severity: 'high',
    status: 'escalated',
    owner: 'alice@coreguard.io',
    summary: 'Key management service exposing rotation endpoint without auth; 2 external probes detected.',
    detected_at: '2024-03-10T03:30:00Z',
    source: 'SIEM',
  },
  {
    id: 'evt-011',
    supplier: 'GlobalMfg Corp',
    part_asset: 'GM-Relay Switch',
    severity: 'medium',
    status: 'open',
    owner: null,
    summary: 'Batch #GM-7712 missing CE marking. Compliance gap under EU Machinery Directive.',
    detected_at: '2024-03-11T11:00:00Z',
    source: 'Compliance Scanner',
  },
  {
    id: 'evt-012',
    supplier: 'PrimeParts Inc',
    part_asset: 'PP-LiPo Battery Pack',
    severity: 'high',
    status: 'reviewed',
    owner: 'bob@coreguard.io',
    summary: 'Thermal runaway reported in 3 field units. Root cause traced to cell oversupply voltage.',
    detected_at: '2024-03-12T15:20:00Z',
    source: 'Field Incident Report',
  },
  {
    id: 'evt-013',
    supplier: 'ClearPath Analytics',
    part_asset: 'CP-Risk API',
    severity: 'low',
    status: 'open',
    owner: null,
    summary: 'API latency SLA breach (p99 > 5s) for 3 consecutive days. No data loss.',
    detected_at: '2024-03-13T09:45:00Z',
    source: 'Monitoring',
  },
  {
    id: 'evt-014',
    supplier: 'Apex Semiconductors',
    part_asset: 'AS-FPGA-Dev Kit',
    severity: 'critical',
    status: 'open',
    owner: null,
    summary: 'Unsigned bitstream found in dev kit samples. Risk of hardware trojan insertion.',
    detected_at: '2024-03-14T07:10:00Z',
    source: 'Vendor Risk Scanner',
  },
  {
    id: 'evt-015',
    supplier: 'FastChain Ltd',
    part_asset: 'FC-SSD Drive (256GB)',
    severity: 'medium',
    status: 'escalated',
    owner: 'manager@coreguard.io',
    summary: 'Cloned firmware detected. Drives reporting false SMART health metrics.',
    detected_at: '2024-03-15T12:00:00Z',
    source: 'QA Inspection',
  },
  {
    id: 'evt-016',
    supplier: 'SecureLink Systems',
    part_asset: 'SL-Firewall v8',
    severity: 'high',
    status: 'open',
    owner: null,
    summary: 'Default admin credentials detected post-deployment. Firewall remotely accessible.',
    detected_at: '2024-03-16T18:00:00Z',
    source: 'CVE Feed',
  },
  {
    id: 'evt-017',
    supplier: 'IronCore Metals',
    part_asset: 'IC-Copper Wire Lot',
    severity: 'low',
    status: 'resolved',
    owner: 'alice@coreguard.io',
    summary: 'Slight purity variance (99.2% vs 99.5% spec). Supplier credited and replaced stock.',
    detected_at: '2024-03-17T10:30:00Z',
    source: 'Lab Analysis',
  },
  {
    id: 'evt-018',
    supplier: 'DataVault Corp',
    part_asset: 'DV-Backup Agent 2.3',
    severity: 'medium',
    status: 'reviewed',
    owner: 'bob@coreguard.io',
    summary: 'Backup agent transmitting telemetry to undisclosed endpoint. Network capture confirmed.',
    detected_at: '2024-03-18T22:00:00Z',
    source: 'SIEM',
  },
  {
    id: 'evt-019',
    supplier: 'GlobalMfg Corp',
    part_asset: 'GM-Industrial Controller',
    severity: 'critical',
    status: 'open',
    owner: null,
    summary: 'Hardcoded credentials in PLC firmware enable remote admin access without password.',
    detected_at: '2024-03-19T05:00:00Z',
    source: 'NIS2 Alert Feed',
  },
  {
    id: 'evt-020',
    supplier: 'NovaTech Logistics',
    part_asset: 'NT-Cold Chain Unit',
    severity: 'high',
    status: 'open',
    owner: null,
    summary: 'Temp excursion: cold chain unit failed for 6h, affecting 200 pharmaceutical units.',
    detected_at: '2024-03-20T14:00:00Z',
    source: 'Internal Telemetry',
  },
  {
    id: 'evt-021',
    supplier: 'ClearPath Analytics',
    part_asset: 'CP-ML Model v4',
    severity: 'medium',
    status: 'open',
    owner: null,
    summary: 'Model drift detected: false-negative rate on critical risk signals increased to 18%.',
    detected_at: '2024-03-21T08:30:00Z',
    source: 'Monitoring',
  },
  {
    id: 'evt-022',
    supplier: 'PrimeParts Inc',
    part_asset: 'PP-Ethernet Switch',
    severity: 'low',
    status: 'open',
    owner: null,
    summary: 'Switch broadcasts vendor-proprietary discovery frames on public VLAN.',
    detected_at: '2024-03-22T11:15:00Z',
    source: 'Compliance Scanner',
  },
  {
    id: 'evt-023',
    supplier: 'Apex Semiconductors',
    part_asset: 'AS-SoC Reference Board',
    severity: 'high',
    status: 'reviewed',
    owner: 'alice@coreguard.io',
    summary: 'Leaked evaluation board schematic includes undocumented debug interfaces.',
    detected_at: '2024-03-23T13:45:00Z',
    source: 'Supplier Audit',
  },
  {
    id: 'evt-024',
    supplier: 'SecureLink Systems',
    part_asset: 'SL-PKI Infrastructure',
    severity: 'critical',
    status: 'escalated',
    owner: 'manager@coreguard.io',
    summary: 'Expired root CA certificate causing cascading failures in chain-of-trust validation.',
    detected_at: '2024-03-24T01:00:00Z',
    source: 'CVE Feed',
  },
  {
    id: 'evt-025',
    supplier: 'FastChain Ltd',
    part_asset: 'FC-USB Hub (7-port)',
    severity: 'medium',
    status: 'open',
    owner: null,
    summary: 'USB hub firmware vulnerable to BadUSB injection. No patch from vendor yet.',
    detected_at: '2024-03-25T09:00:00Z',
    source: 'Vendor Risk Scanner',
  },
];

const EVIDENCE = [
  // evt-001 has 3 evidence items
  { id: 'evi-001a', event_id: 'evt-001', title: 'Authentication Log Export', description: 'Exported authentication attempt logs showing 100% failure rate on AS-7740 units from Q2 batch.', link: 'https://internal.coreguard.io/evidence/evi-001a' },
  { id: 'evi-001b', event_id: 'evt-001', title: 'Counterfeit Analysis Report', description: 'Third-party lab report confirming physical die differences under electron microscope vs genuine units.', link: 'https://internal.coreguard.io/evidence/evi-001b' },
  { id: 'evi-001c', event_id: 'evt-001', title: 'Supplier Invoice Discrepancy', description: 'Invoice chain shows components routed through unauthorized distributor in Shenzhen before delivery.', link: null },
  // evt-003 has 2 evidence items
  { id: 'evi-003a', event_id: 'evt-003', title: 'Firmware Hash Comparison', description: 'SHA-256 hash of deployed firmware does not match vendor-signed baseline on 3 of 12 units.', link: 'https://internal.coreguard.io/evidence/evi-003a' },
  { id: 'evi-003b', event_id: 'evt-003', title: 'Binary Diff Output', description: 'Extracted binary diff showing 47 modified bytes in bootloader region matching known implant pattern.', link: 'https://internal.coreguard.io/evidence/evi-003b' },
  // evt-007 has 2 evidence items
  { id: 'evi-007a', event_id: 'evt-007', title: 'CVE-2024-1337 NVD Entry', description: 'National Vulnerability Database entry for unauthenticated RCE in SL-VPN Appliance v3 firmware < 3.8.2.', link: 'https://nvd.nist.gov/vuln/detail/CVE-2024-1337' },
  { id: 'evi-007b', event_id: 'evt-007', title: 'PoC Exploit Code', description: 'Proof-of-concept exploit published on GitHub. Successfully tested against lab unit — full shell obtained.', link: 'https://internal.coreguard.io/evidence/evi-007b' },
  // evt-010
  { id: 'evi-010a', event_id: 'evt-010', title: 'SIEM Alert Packet Capture', description: 'PCAP file showing 2 external IPs probing the key rotation endpoint without auth headers.', link: 'https://internal.coreguard.io/evidence/evi-010a' },
  // evt-012
  { id: 'evi-012a', event_id: 'evt-012', title: 'Field Incident Reports', description: 'Three customer field reports describing battery swelling and thermal runaway within 48h of first charge.', link: 'https://internal.coreguard.io/evidence/evi-012a' },
  // evt-024
  { id: 'evi-024a', event_id: 'evt-024', title: 'Certificate Expiry Alert', description: 'Automated PKI monitoring system alert for root CA expiry. First detected 2024-03-24T01:00:00Z.', link: 'https://internal.coreguard.io/evidence/evi-024a' },
  { id: 'evi-024b', event_id: 'evt-024', title: 'Cascade Failure Log', description: '47 downstream services failed chain-of-trust validation within 10 minutes of CA expiry.', link: 'https://internal.coreguard.io/evidence/evi-024b' },
];

const TIMELINE = [
  // evt-001 has multiple timeline entries
  { id: 'tl-001a', event_id: 'evt-001', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from NIS2 Alert Feed ingestion.', occurred_at: '2024-03-01T08:15:00Z' },
  { id: 'tl-001b', event_id: 'evt-001', actor: 'system', action: 'evidence_attached', detail: 'Authentication Log Export and Counterfeit Analysis Report attached.', occurred_at: '2024-03-01T08:20:00Z' },
  { id: 'tl-001c', event_id: 'evt-001', actor: 'alice@coreguard.io', action: 'viewed', detail: 'Event reviewed by alice@coreguard.io.', occurred_at: '2024-03-01T09:00:00Z' },
  // evt-002
  { id: 'tl-002a', event_id: 'evt-002', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from Internal Telemetry.', occurred_at: '2024-03-02T11:30:00Z' },
  { id: 'tl-002b', event_id: 'evt-002', actor: 'alice@coreguard.io', action: 'status_changed', detail: 'Status changed from open to reviewed.', occurred_at: '2024-03-02T14:00:00Z' },
  // evt-003
  { id: 'tl-003a', event_id: 'evt-003', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from Vendor Risk Scanner.', occurred_at: '2024-03-03T14:00:00Z' },
  { id: 'tl-003b', event_id: 'evt-003', actor: 'bob@coreguard.io', action: 'status_changed', detail: 'Status changed from open to escalated.', occurred_at: '2024-03-03T16:30:00Z' },
  // Other events
  { id: 'tl-006a', event_id: 'evt-006', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from NIS2 Alert Feed.', occurred_at: '2024-03-06T06:00:00Z' },
  { id: 'tl-006b', event_id: 'evt-006', actor: 'manager@coreguard.io', action: 'status_changed', detail: 'Status changed to resolved. Recall initiated.', occurred_at: '2024-03-06T10:00:00Z' },
  { id: 'tl-007a', event_id: 'evt-007', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from CVE Feed.', occurred_at: '2024-03-07T16:45:00Z' },
  { id: 'tl-010a', event_id: 'evt-010', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from SIEM.', occurred_at: '2024-03-10T03:30:00Z' },
  { id: 'tl-010b', event_id: 'evt-010', actor: 'alice@coreguard.io', action: 'status_changed', detail: 'Status changed to escalated. Security team notified.', occurred_at: '2024-03-10T06:00:00Z' },
  { id: 'tl-024a', event_id: 'evt-024', actor: 'system', action: 'event_created', detail: 'Risk event auto-created from CVE Feed.', occurred_at: '2024-03-24T01:00:00Z' },
  { id: 'tl-024b', event_id: 'evt-024', actor: 'manager@coreguard.io', action: 'status_changed', detail: 'Escalated to PKI team. Emergency cert renewal initiated.', occurred_at: '2024-03-24T01:30:00Z' },
];

const NOTES = [
  // evt-001 has multiple notes
  { id: 'note-001a', event_id: 'evt-001', author: 'alice@coreguard.io', content: 'Reached out to Apex Semiconductors supplier relations. Awaiting response.', created_at: '2024-03-01T09:05:00Z' },
  { id: 'note-001b', event_id: 'evt-001', author: 'bob@coreguard.io', content: 'Lab confirming additional batch samples. Results expected EOD.', created_at: '2024-03-01T11:00:00Z' },
  { id: 'note-001c', event_id: 'evt-001', author: 'manager@coreguard.io', content: 'Placed hold on all Q2 shipments pending investigation outcome.', created_at: '2024-03-01T13:30:00Z' },
  // evt-003
  { id: 'note-003a', event_id: 'evt-003', author: 'bob@coreguard.io', content: 'Quarantined affected units. Engineering reviewing binary diff for known implant signatures.', created_at: '2024-03-03T17:00:00Z' },
  // evt-006
  { id: 'note-006a', event_id: 'evt-006', author: 'manager@coreguard.io', content: 'Full recall authorized. All AS-9900 units pulled from deployment.', created_at: '2024-03-06T10:30:00Z' },
  // evt-010
  { id: 'note-010a', event_id: 'evt-010', author: 'alice@coreguard.io', content: 'Firewall rule added to block external access to rotation endpoint. Vendor notified.', created_at: '2024-03-10T06:15:00Z' },
  // evt-024
  { id: 'note-024a', event_id: 'evt-024', author: 'manager@coreguard.io', content: 'Emergency CAB approved out-of-band cert renewal. New root CA generated and being distributed.', created_at: '2024-03-24T02:00:00Z' },
];

const AUDIT_LOG = [
  { id: 'aud-001', event_id: 'evt-002', actor: 'alice@coreguard.io', field: 'status', old_value: 'open', new_value: 'reviewed', changed_at: '2024-03-02T14:00:00Z' },
  { id: 'aud-002', event_id: 'evt-003', actor: 'bob@coreguard.io', field: 'status', old_value: 'open', new_value: 'escalated', changed_at: '2024-03-03T16:30:00Z' },
  { id: 'aud-003', event_id: 'evt-005', actor: 'alice@coreguard.io', field: 'status', old_value: 'open', new_value: 'ignored', changed_at: '2024-03-05T11:00:00Z' },
  { id: 'aud-004', event_id: 'evt-006', actor: 'manager@coreguard.io', field: 'status', old_value: 'escalated', new_value: 'resolved', changed_at: '2024-03-06T10:00:00Z' },
  { id: 'aud-005', event_id: 'evt-010', actor: 'alice@coreguard.io', field: 'status', old_value: 'open', new_value: 'escalated', changed_at: '2024-03-10T06:00:00Z' },
];

// ─── Seed function ─────────────────────────────────────────────────────────────

function seed() {
  const db = getDb();

  if (RESET) {
    console.log('🔄 Resetting database...');
    // Drop and recreate in correct FK order
    db.exec(`
      DELETE FROM audit_log;
      DELETE FROM notes;
      DELETE FROM timeline_entries;
      DELETE FROM evidence;
      DELETE FROM risk_events;
    `);
    console.log('✅ All data cleared.');
  }

  // Check if already seeded (idempotent)
  const existing = db.prepare('SELECT COUNT(*) as cnt FROM risk_events').get();
  if (existing.cnt > 0 && !RESET) {
    console.log(`ℹ️  Database already has ${existing.cnt} events. Use --reset to re-seed.`);
    closeDb();
    return;
  }

  console.log('🌱 Seeding risk events...');
  const insertEvent = db.prepare(`
    INSERT INTO risk_events (id, supplier, part_asset, severity, status, owner, summary, detected_at, source)
    VALUES (@id, @supplier, @part_asset, @severity, @status, @owner, @summary, @detected_at, @source)
  `);

  const insertEvidence = db.prepare(`
    INSERT INTO evidence (id, event_id, title, description, link)
    VALUES (@id, @event_id, @title, @description, @link)
  `);

  const insertTimeline = db.prepare(`
    INSERT INTO timeline_entries (id, event_id, actor, action, detail, occurred_at)
    VALUES (@id, @event_id, @actor, @action, @detail, @occurred_at)
  `);

  const insertNote = db.prepare(`
    INSERT INTO notes (id, event_id, author, content, created_at)
    VALUES (@id, @event_id, @author, @content, @created_at)
  `);

  const insertAudit = db.prepare(`
    INSERT INTO audit_log (id, event_id, actor, field, old_value, new_value, changed_at)
    VALUES (@id, @event_id, @actor, @field, @old_value, @new_value, @changed_at)
  `);

  const seedAll = db.transaction(() => {
    for (const e of EVENTS) insertEvent.run(e);
    for (const ev of EVIDENCE) insertEvidence.run(ev);
    for (const tl of TIMELINE) insertTimeline.run(tl);
    for (const n of NOTES) insertNote.run(n);
    for (const a of AUDIT_LOG) insertAudit.run(a);
  });

  seedAll();

  console.log(`✅ Seeded ${EVENTS.length} events, ${EVIDENCE.length} evidence items, ${TIMELINE.length} timeline entries, ${NOTES.length} notes, ${AUDIT_LOG.length} audit entries.`);
  closeDb();
}

seed();
