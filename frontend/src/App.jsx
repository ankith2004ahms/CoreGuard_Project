import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import Layout from './components/Layout'
import EventQueue from './pages/EventQueue'
import EventDetail from './pages/EventDetail'

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/events" replace />} />
            <Route path="/events" element={<EventQueue />} />
            <Route path="/events/:id" element={<EventDetail />} />
          </Routes>
        </Layout>
      </ToastProvider>
    </AuthProvider>
  )
}
