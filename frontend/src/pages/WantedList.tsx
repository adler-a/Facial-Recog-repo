import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { WantedProfile } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

export default function WantedList() {
  const { user } = useAuth()
  const [profiles, setProfiles] = useState<WantedProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    aliases: '',
    date_of_birth: '',
    nationality: '',
    description: '',
    charges: '',
    alert_level: 'medium',
  })

  const load = () => {
    setLoading(true)
    api.wanted
      .list({ limit: 100, active_only: false })
      .then(setProfiles)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const aliases = form.aliases ? form.aliases.split(',').map((s) => s.trim()).filter(Boolean) : undefined
    api.wanted
      .create({
        full_name: form.full_name,
        aliases,
        date_of_birth: form.date_of_birth || undefined,
        nationality: form.nationality || undefined,
        description: form.description || undefined,
        charges: form.charges || undefined,
        alert_level: form.alert_level,
      })
      .then(() => {
        setShowForm(false)
        setForm({ full_name: '', aliases: '', date_of_birth: '', nationality: '', description: '', charges: '', alert_level: 'medium' })
        load()
      })
      .catch((e) => alert(e instanceof Error ? e.message : 'Failed'))
  }

  const handleAddPhoto = (profileId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    api.wanted
      .addEmbedding(profileId, file)
      .then(() => load())
      .catch((err) => alert(err instanceof Error ? err.message : 'Failed'))
    e.target.value = ''
  }

  const handleRemoveImages = (profileId: number) => {
    if (!confirm('Remove all face photos for this profile?')) return
    api.wanted
      .deleteEmbeddings(profileId)
      .then(() => load())
      .catch((err) => alert(err instanceof Error ? err.message : 'Failed'))
  }

  const canEdit = user?.role === 'admin' || user?.role === 'officer'

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Wanted list</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
        Manage wanted profiles and add face photos for matching.
      </p>
      {canEdit && (
        <button type="button" className="btn btn-primary" style={{ marginBottom: '1rem' }} onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add profile'}
        </button>
      )}
      {showForm && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>New profile</h3>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Full name *</label>
              <input
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label>Aliases (comma-separated)</label>
              <input value={form.aliases} onChange={(e) => setForm((f) => ({ ...f, aliases: e.target.value }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>Date of birth</label>
                <input value={form.date_of_birth} onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Nationality</label>
                <input value={form.nationality} onChange={(e) => setForm((f) => ({ ...f, nationality: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="form-group">
              <label>Charges</label>
              <input value={form.charges} onChange={(e) => setForm((f) => ({ ...f, charges: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Alert level</label>
              <select value={form.alert_level} onChange={(e) => setForm((f) => ({ ...f, alert_level: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {profiles.map((p) => (
            <div key={p.id} className="card" style={{ marginBottom: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <strong>{p.full_name}</strong>
                <span className={`badge badge-${p.alert_level}`} style={{ marginLeft: '0.5rem' }}>{p.alert_level}</span>
                {!p.is_active && <span style={{ marginLeft: '0.5rem', color: 'var(--text-secondary)' }}>(inactive)</span>}
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {p.embedding_count ?? 0} face photo(s)
                </div>
              </div>
              {canEdit && (
                <div>
                  <label htmlFor={`upload-${p.id}`} className="btn btn-secondary" style={{ marginBottom: 0 }}>
                    Add face photo
                  </label>
                  <input
                    id={`upload-${p.id}`}
                    type="file"
                    accept="image/*"
                    style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
                    onChange={(e) => handleAddPhoto(p.id, e)}
                  />
                  {(p.embedding_count ?? 0) > 0 && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ marginLeft: '0.5rem', marginBottom: 0 }}
                      onClick={() => handleRemoveImages(p.id)}
                    >
                      Remove images
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
          {profiles.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No profiles. Add one to enable matching.</p>}
        </div>
      )}
    </div>
  )
}
