/* ── Context (user/role state) ── */
import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)

const USERS = [
  { email: 'alice@coreguard.io',   role: 'operator', name: 'Alice Chen',    avatar: 'AC' },
  { email: 'bob@coreguard.io',     role: 'operator', name: 'Bob Martinez',  avatar: 'BM' },
  { email: 'manager@coreguard.io', role: 'manager',  name: 'Morgan Lee',    avatar: 'ML' },
  { email: 'admin@coreguard.io',   role: 'admin',    name: 'Admin User',    avatar: 'AU' },
]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(USERS[0])

  function switchUser(email) {
    const found = USERS.find(u => u.email === email)
    if (found) setUser(found)
  }

  return (
    <AuthContext.Provider value={{ user, users: USERS, switchUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
