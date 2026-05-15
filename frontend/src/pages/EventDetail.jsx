import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useApi } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './EventDetail.css'

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  })
}

// ── Role-gated action buttons ──────────────────────────────────
function ActionButtons({ event, role, onAction }) {
  const canReview   = ['operator','manager','admin'].includes(role)
  const canIgnore   = ['operator','manager','admin'].includes(role)
  const canEscalate = ['manager','admin'].includes(role)
  const canResolve  = ['manager','admin'].includes(role)

  const actions = [
    { id: 'btn-review',   label: 'Mark Reviewed', status: 'reviewed',  show: canReview,   cls: 'btn-ghost',   disabled: event.status === 'reviewed' },
    { id: 'btn-ignore',   label: 'Ignore',        status: 'ignored',   show: canIgnore,   cls: 'btn-ghost',   disabled: event.status === 'ignored' },
    { id: 'btn-escalate', label: '⬆ Escalate',    status: 'escalated', show: canEscalate, cls: 'btn-danger',  disabled: event.status === 'escalated' },
    { id: 'btn-resolve',  label: '✓ Resolve',     status: 'resolved',  show: canResolve,  cls: 'btn-primary', disabled: event.status === 'resolved' },
  ]

  return (
    <div className="action-buttons">
      {actions.filter(a => a.show).map(a => (
        <button
          key={a.status} id={a.id}
          className={`btn ${a.cls}`}
          disabled={a.disabled}
          onClick={() => onAction(a.status)}
          aria-label={`${a.label} this event`}
        >
          {a.label}
        </button>
      ))}
    </div>
  )
}

// ── Timeline entry ─────────────────────────────────────────────
function TimelineEntry({ entry }) {
  const icons = {
    event_created:   '🔔',
    status_changed:  '🔄',
    owner_changed:   '👤',
    note_added:      '💬',
    evidence_attached: '📎',
    viewed:          '👁',
  }
  return (
    <div className="timeline-entry">
      <div className="timeline-icon">{icons[entry.action] || '•'}</div>
      <div className="timeline-body">
        <p className="timeline-detail">{entry.detail || entry.action}</p>
        <span className="timeline-meta">
          <strong>{entry.actor}</strong> · {formatDate(entry.occurred_at)}
        </span>
      </div>
    </div>
  )
}

// ── Audit log row ──────────────────────────────────────────────
function AuditRow({ entry }) {
  return (
    <tr>
      <td className="mono">{formatDate(entry.changed_at)}</td>
      <td>{entry.actor}</td>
      <td><code>{entry.field}</code></td>
      <td><span className="audit-val old">{entry.old_value || '—'}</span></td>
      <td><span className="audit-val new">{entry.new_value || '—'}</span></td>
    </tr>
  )
}

// ── Main page ──────────────────────────────────────────────────
export default function EventDetail() {
  const { id } = useParams()
  const api = useApi()
  const { user } = useAuth()
  const toast = useToast()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [noteText, setNoteText] = useState('')
  const [noteLoading, setNoteLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('timeline')
  const [ownerInput, setOwnerInput] = useState('')
  const [showOwnerEdit, setShowOwnerEdit] = useState(false)

  async function loadEvent() {
    setLoading(true)
    try {
      const data = await api.getEvent(id)
      setEvent(data)
      setOwnerInput(data.owner || '')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadEvent() }, [id])

  async function handleAction(status) {
    setActionLoading(true)
    try {
      await api.updateStatus(id, status)
      toast(`Event marked as ${status}`, 'success')
      await loadEvent()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleOwnerSave() {
    try {
      await api.updateOwner(id, ownerInput.trim() || null)
      toast('Owner updated', 'success')
      setShowOwnerEdit(false)
      await loadEvent()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  async function handleAddNote(e) {
    e.preventDefault()
    if (!noteText.trim()) return
    setNoteLoading(true)
    try {
      await api.addNote(id, noteText)
      toast('Note added', 'success')
      setNoteText('')
      await loadEvent()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setNoteLoading(false)
    }
  }

  if (loading) return <div className="detail-loading"><div className="spinner" /><span>Loading event…</span></div>
  if (!event) return <div className="detail-loading"><p>Event not found.</p></div>

  return (
    <div className="event-detail page-enter">
      {/* ── Back breadcrumb ── */}
      <Link to="/events" className="breadcrumb" id="back-to-queue">
        ← Back to Risk Queue
      </Link>

      {/* ── Event header ── */}
      <div className="detail-header card">
        <div className="detail-header-top">
          <div className="detail-badges">
            <span className={`badge ${event.severity}`}>{event.severity}</span>
            <span className={`status-chip ${event.status}`}>{event.status}</span>
            <span className="source-tag">{event.source}</span>
          </div>
          <ActionButtons event={event} role={user.role} onAction={handleAction} />
        </div>

        <h1 className="detail-summary">{event.summary}</h1>

        <div className="detail-meta">
          <div className="meta-item">
            <span className="meta-label">Supplier</span>
            <span className="meta-value">{event.supplier}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Part / Asset</span>
            <span className="meta-value mono">{event.part_asset}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Detected</span>
            <span className="meta-value">{formatDate(event.detected_at)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Event ID</span>
            <span className="meta-value mono">{event.id}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Owner</span>
            <div className="owner-edit-wrap">
              {showOwnerEdit ? (
                <div className="owner-edit-row">
                  <input
                    id="owner-input"
                    className="input owner-input"
                    value={ownerInput}
                    onChange={e => setOwnerInput(e.target.value)}
                    placeholder="user@coreguard.io"
                  />
                  <button className="btn btn-primary btn-sm" onClick={handleOwnerSave} id="save-owner-btn">Save</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowOwnerEdit(false)}>Cancel</button>
                </div>
              ) : (
                <div className="owner-display">
                  <span className="meta-value">{event.owner || 'Unassigned'}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => setShowOwnerEdit(true)} id="edit-owner-btn">Edit</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        {/* ── Left: Timeline + Notes + Audit ── */}
        <div className="detail-main">
          {/* Tabs */}
          <div className="tabs card">
            <div className="tab-bar">
              {[
                { key: 'timeline', label: `Timeline (${event.timeline?.length || 0})` },
                { key: 'notes',    label: `Notes (${event.notes?.length || 0})` },
                { key: 'audit',    label: `Audit Log (${event.auditLog?.length || 0})` },
              ].map(t => (
                <button
                  key={t.key}
                  id={`tab-${t.key}`}
                  className={`tab-btn ${activeTab === t.key ? 'active' : ''}`}
                  onClick={() => setActiveTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Timeline tab */}
            {activeTab === 'timeline' && (
              <div className="tab-content" id="timeline-panel">
                {event.timeline?.length === 0
                  ? <p className="empty-tab">No timeline entries yet.</p>
                  : event.timeline?.map(tl => <TimelineEntry key={tl.id} entry={tl} />)
                }
              </div>
            )}

            {/* Notes tab */}
            {activeTab === 'notes' && (
              <div className="tab-content" id="notes-panel">
                {event.notes?.map(n => (
                  <div key={n.id} className="note-item">
                    <div className="note-header">
                      <span className="note-author">{n.author}</span>
                      <span className="note-date">{formatDate(n.created_at)}</span>
                    </div>
                    <p className="note-content">{n.content}</p>
                  </div>
                ))}
                <form className="add-note-form" onSubmit={handleAddNote} id="add-note-form">
                  <textarea
                    id="note-textarea"
                    className="input note-textarea"
                    placeholder="Add an internal note…"
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                    rows={3}
                  />
                  <button id="submit-note-btn" type="submit" className="btn btn-primary" disabled={noteLoading || !noteText.trim()}>
                    {noteLoading ? 'Saving…' : 'Add Note'}
                  </button>
                </form>
              </div>
            )}

            {/* Audit log tab */}
            {activeTab === 'audit' && (
              <div className="tab-content" id="audit-panel">
                {event.auditLog?.length === 0
                  ? <p className="empty-tab">No audit entries yet.</p>
                  : (
                    <table className="audit-table">
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Actor</th>
                          <th>Field</th>
                          <th>Old Value</th>
                          <th>New Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {event.auditLog?.map(a => <AuditRow key={a.id} entry={a} />)}
                      </tbody>
                    </table>
                  )
                }
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Evidence ── */}
        <aside className="detail-sidebar">
          <div className="card">
            <h2 className="sidebar-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>
              </svg>
              Evidence ({event.evidence?.length || 0})
            </h2>
            {event.evidence?.length === 0
              ? <p className="empty-tab">No evidence attached.</p>
              : event.evidence?.map(ev => (
                <div key={ev.id} className="evidence-item">
                  <p className="evidence-title">{ev.title}</p>
                  <p className="evidence-desc">{ev.description}</p>
                  {ev.link && (
                    <a href={ev.link} target="_blank" rel="noopener noreferrer" className="evidence-link">
                      View source →
                    </a>
                  )}
                </div>
              ))
            }
          </div>
        </aside>
      </div>
    </div>
  )
}
