import { useAuth } from '../context/AuthContext'
import { Link, useLocation } from 'react-router-dom'
import './Layout.css'

export default function Layout({ children }) {
  const { user, users, switchUser } = useAuth()
  const location = useLocation()

  return (
    <div className="layout">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <div>
            <span className="brand-name">CoreGuard</span>
            <span className="brand-sub">Risk Review Console</span>
          </div>
        </div>

        <nav className="topbar-nav">
          <Link to="/events" className={`nav-link ${location.pathname.startsWith('/events') ? 'active' : ''}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
            Risk Events
          </Link>
        </nav>

        <div className="topbar-right">
          <div className="role-switcher">
            <span className="role-label">Role:</span>
            <select
              id="role-switcher-select"
              className="select role-select"
              value={user.email}
              onChange={e => switchUser(e.target.value)}
              aria-label="Switch active user role"
            >
              {users.map(u => (
                <option key={u.email} value={u.email}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <div className="user-avatar" title={`${user.name} — ${user.role}`}>
            {user.avatar}
          </div>
        </div>
      </header>

      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
