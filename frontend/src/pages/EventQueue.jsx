import { useState, useEffect, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api/client'
import { useToast } from '../context/ToastContext'
import './EventQueue.css'

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

function SeverityDot({ severity }) {
  return <span className={`badge ${severity}`}>{severity}</span>
}

function StatusChip({ status }) {
  return <span className={`status-chip ${status}`}>{status}</span>
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

export default function EventQueue() {
  const api = useApi()
  const toast = useToast()

  const [events, setEvents] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 })
  const [filters, setFilters] = useState({ severity: '', status: '', supplier: '', search: '', sort: 'detected_at', order: 'desc' })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filterOptions, setFilterOptions] = useState({ suppliers: [], statuses: [], severities: [] })
  const [lastRefresh, setLastRefresh] = useState(null)
  const refreshTimerRef = useRef(null)

  const fetchEvents = useCallback(async (pg = page) => {
    setLoading(true)
    try {
      const params = { page: pg, limit: 20, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }
      const res = await api.getEvents(params)
      setEvents(res.data)
      setPagination(res.pagination)
      setLastRefresh(new Date())
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [filters, page])

  // Load filter options once
  useEffect(() => {
    api.getFilters().then(setFilterOptions).catch(() => {})
  }, [])

  // Fetch events on filter/page change
  useEffect(() => { fetchEvents(page) }, [filters, page])

  // 30s auto-refresh
  useEffect(() => {
    refreshTimerRef.current = setInterval(() => fetchEvents(page), 30000)
    return () => clearInterval(refreshTimerRef.current)
  }, [fetchEvents])

  function handleFilterChange(key, val) {
    setFilters(f => ({ ...f, [key]: val }))
    setPage(1)
  }

  function handleReset() {
    setFilters({ severity: '', status: '', supplier: '', search: '', sort: 'detected_at', order: 'desc' })
    setPage(1)
  }

  const activeFilterCount = Object.values(filters).filter(v => v && v !== 'detected_at' && v !== 'desc').length

  return (
    <div className="event-queue page-enter">
      {/* ── Page header ── */}
      <div className="queue-header">
        <div>
          <h1 className="queue-title">Risk Event Queue</h1>
          <p className="queue-subtitle">
            {loading ? 'Loading…' : `${pagination.total} events`}
            {lastRefresh && <span className="last-refresh">· Last refreshed {lastRefresh.toLocaleTimeString()}</span>}
          </p>
        </div>
        <button id="refresh-btn" className="btn btn-ghost" onClick={() => fetchEvents(page)} disabled={loading}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: loading ? 'rotate(360deg)' : 'none', transition: 'transform 0.5s' }}>
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </div>

      {/* ── Filters bar ── */}
      <div className="filters-bar card">
        <div className="filters-row">
          <div className="filter-group" style={{ flex: 2 }}>
            <label htmlFor="search-input" className="filter-label">Search</label>
            <input
              id="search-input"
              type="search"
              className="input"
              placeholder="Supplier, part, summary…"
              value={filters.search}
              onChange={e => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label htmlFor="severity-filter" className="filter-label">Severity</label>
            <select id="severity-filter" className="select" value={filters.severity} onChange={e => handleFilterChange('severity', e.target.value)}>
              <option value="">All severities</option>
              {['critical','high','medium','low'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="status-filter" className="filter-label">Status</label>
            <select id="status-filter" className="select" value={filters.status} onChange={e => handleFilterChange('status', e.target.value)}>
              <option value="">All statuses</option>
              {['open','reviewed','escalated','ignored','resolved'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="supplier-filter" className="filter-label">Supplier</label>
            <select id="supplier-filter" className="select" value={filters.supplier} onChange={e => handleFilterChange('supplier', e.target.value)}>
              <option value="">All suppliers</option>
              {filterOptions.suppliers.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="sort-filter" className="filter-label">Sort by</label>
            <select id="sort-filter" className="select" value={`${filters.sort}:${filters.order}`} onChange={e => { const [sort, order] = e.target.value.split(':'); handleFilterChange('sort', sort); setFilters(f => ({ ...f, order })) }}>
              <option value="detected_at:desc">Newest first</option>
              <option value="detected_at:asc">Oldest first</option>
              <option value="severity:asc">Severity ↑</option>
              <option value="severity:desc">Severity ↓</option>
              <option value="status:asc">Status A–Z</option>
            </select>
          </div>
          {activeFilterCount > 0 && (
            <button className="btn btn-ghost reset-btn" onClick={handleReset} id="reset-filters-btn">
              Clear ({activeFilterCount})
            </button>
          )}
        </div>
      </div>

      {/* ── Event table ── */}
      <div className="events-table-wrap card">
        {loading && events.length === 0 ? (
          <div className="table-loading"><div className="spinner" /><span>Loading events…</span></div>
        ) : events.length === 0 ? (
          <div className="table-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            <p>No events match your filters.</p>
            <button className="btn btn-ghost" onClick={handleReset}>Clear filters</button>
          </div>
        ) : (
          <table className="events-table" id="events-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Supplier</th>
                <th>Part / Asset</th>
                <th>Summary</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Detected</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {events.map(evt => (
                <tr key={evt.id} className={`event-row sev-${evt.severity}`}>
                  <td><SeverityDot severity={evt.severity} /></td>
                  <td className="supplier-cell">{evt.supplier}</td>
                  <td className="asset-cell mono">{evt.part_asset}</td>
                  <td className="summary-cell">{evt.summary}</td>
                  <td><StatusChip status={evt.status} /></td>
                  <td className="owner-cell">{evt.owner ? <span className="owner-chip">{evt.owner.split('@')[0]}</span> : <span className="unassigned">—</span>}</td>
                  <td className="date-cell">{formatDate(evt.detected_at)}</td>
                  <td>
                    <Link to={`/events/${evt.id}`} className="btn btn-ghost btn-sm" id={`view-event-${evt.id}`} aria-label={`View event ${evt.id}`}>
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} id="prev-page-btn">
            ← Prev
          </button>
          <span className="page-info">Page {page} of {pagination.totalPages}</span>
          <button className="btn btn-ghost btn-sm" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} id="next-page-btn">
            Next →
          </button>
        </div>
      )}
    </div>
  )
}
