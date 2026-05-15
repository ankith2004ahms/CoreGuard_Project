import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import { ToastProvider } from '../../context/ToastContext'
import EventQueue from '../../pages/EventQueue'
import EventDetail from '../../pages/EventDetail'

// ── Mock the API client ────────────────────────────────────────
const mockGetEvents = vi.fn()
const mockGetFilters = vi.fn()
const mockGetEvent = vi.fn()
const mockUpdateStatus = vi.fn()
const mockAddNote = vi.fn()
const mockUpdateOwner = vi.fn()
const mockGetAuditLog = vi.fn()

vi.mock('../../api/client', () => ({
  useApi: () => ({
    getEvents: mockGetEvents,
    getFilters: mockGetFilters,
    getEvent: mockGetEvent,
    updateStatus: mockUpdateStatus,
    addNote: mockAddNote,
    updateOwner: mockUpdateOwner,
    getAuditLog: mockGetAuditLog,
  }),
}))

// ── Mock react-router useParams ────────────────────────────────
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, useParams: () => ({ id: 'evt-001' }) }
})

// ── Fixtures ────────────────────────────────────────────────────
const MOCK_EVENTS = [
  { id: 'evt-001', supplier: 'Apex Semiconductors', part_asset: 'AS-7740', severity: 'critical', status: 'open', owner: null, summary: 'Counterfeit chips detected', detected_at: '2024-03-01T08:15:00Z', source: 'NIS2' },
  { id: 'evt-002', supplier: 'NovaTech', part_asset: 'Shipment #1', severity: 'high', status: 'reviewed', owner: 'alice@coreguard.io', summary: 'GPS anomaly detected', detected_at: '2024-03-02T10:00:00Z', source: 'Telemetry' },
]

const MOCK_EVENT_DETAIL = {
  ...MOCK_EVENTS[0],
  evidence: [{ id: 'evi-1', title: 'Auth Log', description: 'Log showing failures', link: null }],
  timeline: [{ id: 'tl-1', actor: 'system', action: 'event_created', detail: 'Created from feed', occurred_at: '2024-03-01T08:15:00Z' }],
  notes: [{ id: 'note-1', author: 'alice@coreguard.io', content: 'Investigating now', created_at: '2024-03-01T09:00:00Z' }],
  auditLog: [{ id: 'aud-1', actor: 'alice@coreguard.io', field: 'status', old_value: 'open', new_value: 'reviewed', changed_at: '2024-03-01T10:00:00Z' }],
}

function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ToastProvider>
          {ui}
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  )
}

// ── Tests ────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks()
  mockGetEvents.mockResolvedValue({ data: MOCK_EVENTS, pagination: { total: 2, page: 1, totalPages: 1, limit: 20 } })
  mockGetFilters.mockResolvedValue({ suppliers: ['Apex Semiconductors', 'NovaTech'], statuses: ['open','reviewed'], severities: ['critical','high'] })
  mockGetEvent.mockResolvedValue(MOCK_EVENT_DETAIL)
  mockUpdateStatus.mockResolvedValue({ ...MOCK_EVENT_DETAIL, status: 'reviewed' })
  mockAddNote.mockResolvedValue({ id: 'note-new', author: 'alice@coreguard.io', content: 'Test note', created_at: '2024-03-02T00:00:00Z' })
  mockUpdateOwner.mockResolvedValue({ ...MOCK_EVENT_DETAIL, owner: 'alice@coreguard.io' })
})

describe('EventQueue Page', () => {
  it('FE-T01: renders event table with event rows', async () => {
    renderWithProviders(<EventQueue />)
    expect(await screen.findByText('Apex Semiconductors')).toBeInTheDocument()
    expect(await screen.findByText('NovaTech')).toBeInTheDocument()
  })

  it('FE-T02: renders severity badges', async () => {
    renderWithProviders(<EventQueue />)
    expect(await screen.findByText('critical')).toBeInTheDocument()
    expect(await screen.findByText('high')).toBeInTheDocument()
  })

  it('FE-T03: search input triggers API call with search param', async () => {
    renderWithProviders(<EventQueue />)
    const searchInput = await screen.findByPlaceholderText(/supplier, part, summary/i)
    fireEvent.change(searchInput, { target: { value: 'counterfeit' } })
    await waitFor(() => {
      expect(mockGetEvents).toHaveBeenCalledWith(expect.objectContaining({ search: 'counterfeit' }))
    })
  })

  it('FE-T04: severity filter triggers API call', async () => {
    renderWithProviders(<EventQueue />)
    await screen.findByText('Apex Semiconductors')
    const sevFilter = screen.getByLabelText ? screen.getAllByRole('combobox')[0] : document.getElementById('severity-filter')
    fireEvent.change(sevFilter || document.getElementById('severity-filter'), { target: { value: 'critical' } })
    await waitFor(() => {
      expect(mockGetEvents).toHaveBeenCalledWith(expect.objectContaining({ severity: 'critical' }))
    })
  })

  it('FE-T05: View button links to event detail page', async () => {
    renderWithProviders(<EventQueue />)
    const viewBtn = await screen.findByLabelText('View event evt-001')
    expect(viewBtn).toHaveAttribute('href', '/events/evt-001')
  })
})

describe('EventDetail Page', () => {
  it('FE-T06: renders event summary and metadata', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    expect(await screen.findByText('Counterfeit chips detected')).toBeInTheDocument()
    expect(await screen.findByText('Apex Semiconductors')).toBeInTheDocument()
  })

  it('FE-T07: renders evidence in sidebar', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    expect(await screen.findByText('Auth Log')).toBeInTheDocument()
  })

  it('FE-T08: renders timeline entries', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    expect(await screen.findByText('Created from feed')).toBeInTheDocument()
  })

  it('FE-T09: can switch to notes tab and see existing notes', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    await screen.findByText('Counterfeit chips detected')
    fireEvent.click(document.getElementById('tab-notes'))
    expect(await screen.findByText('Investigating now')).toBeInTheDocument()
  })

  it('FE-T10: can add a note via the note form', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    await screen.findByText('Counterfeit chips detected')
    fireEvent.click(document.getElementById('tab-notes'))
    const textarea = await screen.findByPlaceholderText(/add an internal note/i)
    fireEvent.change(textarea, { target: { value: 'New test note content' } })
    fireEvent.click(document.getElementById('submit-note-btn'))
    await waitFor(() => expect(mockAddNote).toHaveBeenCalledWith('evt-001', 'New test note content'))
  })

  it('FE-T11: can switch to audit log tab', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    await screen.findByText('Counterfeit chips detected')
    fireEvent.click(document.getElementById('tab-audit'))
    expect(await screen.findByText('alice@coreguard.io')).toBeInTheDocument()
  })

  it('FE-T12: Mark Reviewed button calls updateStatus', async () => {
    renderWithProviders(<EventDetail />, { route: '/events/evt-001' })
    await screen.findByText('Counterfeit chips detected')
    const reviewBtn = document.getElementById('btn-review')
    fireEvent.click(reviewBtn)
    await waitFor(() => expect(mockUpdateStatus).toHaveBeenCalledWith('evt-001', 'reviewed'))
  })
})
