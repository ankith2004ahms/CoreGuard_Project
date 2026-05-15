import { useAuth } from '../context/AuthContext'

const BASE = '/api'

function getHeaders(user) {
  return {
    'Content-Type': 'application/json',
    'X-User-Email': user.email,
    'X-User-Role': user.role,
  }
}

async function apiFetch(path, options, user) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...getHeaders(user), ...options?.headers },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

// Hook for use inside components
export function useApi() {
  const { user } = useAuth()

  return {
    getEvents: (params = {}) => {
      const qs = new URLSearchParams(params).toString()
      return apiFetch(`/events${qs ? `?${qs}` : ''}`, {}, user)
    },
    getEvent: (id) => apiFetch(`/events/${id}`, {}, user),
    getFilters: () => apiFetch('/events/meta/filters', {}, user),
    updateStatus: (id, status) =>
      apiFetch(`/events/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }, user),
    updateOwner: (id, owner) =>
      apiFetch(`/events/${id}/owner`, { method: 'PATCH', body: JSON.stringify({ owner }) }, user),
    addNote: (id, content) =>
      apiFetch(`/events/${id}/notes`, { method: 'POST', body: JSON.stringify({ content }) }, user),
    getAuditLog: (id) => apiFetch(`/events/${id}/audit`, {}, user),
  }
}
