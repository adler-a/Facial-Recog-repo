import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { DashboardStats } from '../api/client'

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.dashboard
      .stats()
      .then(setStats)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ color: 'var(--text-secondary)' }}>Loading stats…</p>
  if (error) return <div className="alert alert-danger">{error}</div>
  if (!stats) return null

  const cards = [
    { label: 'Total searches', value: stats.total_searches },
    { label: 'Total matches', value: stats.total_matches },
    { label: 'Wanted profiles', value: stats.total_wanted_profiles },
    { label: 'Verified matches', value: stats.verified_matches },
    { label: 'Searches today', value: stats.searches_today },
    { label: 'Matches today', value: stats.matches_today },
  ]

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Dashboard</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
        Detection statistics and monitoring.
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '1rem',
        }}
      >
        {cards.map(({ label, value }) => (
          <div key={label} className="card" style={{ marginBottom: 0 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              {label}
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
