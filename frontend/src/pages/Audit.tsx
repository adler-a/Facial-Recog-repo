import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { AuditLogEntry } from '../api/client'

export default function Audit() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.audit
      .list({ limit: 100 })
      .then(setLogs)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Audit log</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Activity log for accountability and compliance.</p>
      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading…</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Time</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Action</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Resource</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Details</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem', fontSize: '0.9rem' }}>{new Date(l.created_at).toLocaleString()}</td>
                  <td style={{ padding: '0.5rem' }}>{l.action}</td>
                  <td style={{ padding: '0.5rem' }}>{l.resource ?? '—'}</td>
                  <td style={{ padding: '0.5rem', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.details ?? '—'}</td>
                  <td style={{ padding: '0.5rem' }}>{l.ip_address ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && <p style={{ padding: '1rem', color: 'var(--text-secondary)' }}>No audit entries.</p>}
        </div>
      )}
    </div>
  )
}
