import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Facial Recognition System</h1>
        <nav className="app-nav">
          <NavLink to="/capture" end className={({ isActive }) => isActive ? 'active' : ''}>Capture</NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>Dashboard</NavLink>
          <NavLink to="/matches" className={({ isActive }) => isActive ? 'active' : ''}>Match History</NavLink>
          {(user?.role === 'admin' || user?.role === 'officer') && (
            <NavLink to="/wanted" className={({ isActive }) => isActive ? 'active' : ''}>Wanted List</NavLink>
          )}
          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin" className={({ isActive }) => isActive ? 'active' : ''}>Admin</NavLink>
              <NavLink to="/audit" className={({ isActive }) => isActive ? 'active' : ''}>Audit Log</NavLink>
            </>
          )}
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            {user?.full_name} ({user?.role})
          </span>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}