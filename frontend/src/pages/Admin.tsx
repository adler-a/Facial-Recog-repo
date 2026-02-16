import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { User } from '../api/client'

export default function Admin() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'viewer' as string })

  const load = () => {
    setLoading(true)
    api.admin
      .users()
      .then(setUsers)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    api.admin
      .createUser(form)
      .then(() => {
        setShowForm(false)
        setForm({ email: '', password: '', full_name: '', role: 'viewer' })
        load()
      })
      .catch((e) => alert(e instanceof Error ? e.message : 'Failed'))
  }

  const toggleActive = (userId: number, active: boolean) => {
    api.admin.setUserActive(userId, active).then(() => load()).catch((e) => alert(e instanceof Error ? e.message : 'Failed'))
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Admin – Users</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Manage user accounts and roles.</p>
      <button type="button" className="btn btn-primary" style={{ marginBottom: '1rem' }} onClick={() => setShowForm(!showForm)}>
        {showForm ? 'Cancel' : 'Add user'}
      </button>
      {showForm && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>New user</h3>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Password *</label>
              <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Full name *</label>
              <input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="viewer">Viewer</option>
                <option value="officer">Officer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Create</button>
          </form>
        </div>
      )}
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading…</p>
      ) : (
        <div className="card" style={{ marginBottom: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '0.5rem' }}>Name</th>
                <th style={{ textAlign: 'left', padding: '0.5rem' }}>Email</th>
                <th style={{ textAlign: 'left', padding: '0.5rem' }}>Role</th>
                <th style={{ textAlign: 'left', padding: '0.5rem' }}>Status</th>
                <th style={{ textAlign: 'left', padding: '0.5rem' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem' }}>{u.full_name}</td>
                  <td style={{ padding: '0.5rem' }}>{u.email}</td>
                  <td style={{ padding: '0.5rem' }}>{u.role}</td>
                  <td style={{ padding: '0.5rem' }}>{u.is_active ? 'Active' : 'Inactive'}</td>
                  <td style={{ padding: '0.5rem' }}>
                    {u.is_active ? (
                      <button type="button" className="btn btn-secondary" style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }} onClick={() => toggleActive(u.id, false)}>Deactivate</button>
                    ) : (
                      <button type="button" className="btn btn-primary" style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }} onClick={() => toggleActive(u.id, true)}>Activate</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
