import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Capture from './pages/Capture'
import Dashboard from './pages/Dashboard'
import Matches from './pages/Matches'
import WantedList from './pages/WantedList'
import Admin from './pages/Admin'
import Audit from './pages/Audit'

function Protected({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="app-main">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && roles.length && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Navigate to="/capture" replace />} />
        <Route path="capture" element={<Capture />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="matches" element={<Matches />} />
        <Route path="wanted" element={<Protected roles={['admin', 'officer']}><WantedList /></Protected>} />
        <Route path="admin" element={<Protected roles={['admin']}><Admin /></Protected>} />
        <Route path="audit" element={<Protected roles={['admin']}><Audit /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
