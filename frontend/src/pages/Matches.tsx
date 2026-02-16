import { useState, useEffect } from 'react'
import { api } from '../api/client'
import type { MatchRecord } from '../api/client'
import { useAuth } from '../contexts/AuthContext'

export default function Matches() {
  const { user } = useAuth()
  const [records, setRecords] = useState<MatchRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [matchedOnly, setMatchedOnly] = useState(false)
  const [verifyingId, setVerifyingId] = useState<number | null>(null)

  const load = () => {
    setLoading(true)
    api.matches.list({ limit: 50, matched_only: matchedOnly }).then(setRecords).catch((e) => setError(e instanceof Error ? e.message : 'Failed')).finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [matchedOnly])

  const handleVerify = (id: number, verified: boolean) => {
    if (user?.role !== 'admin' && user?.role !== 'officer') return
    setVerifyingId(id)
    api.matches.verify(id, verified).then(() => load()).catch((e) => alert(e instanceof Error ? e.message : 'Failed')).finally(() => setVerifyingId(null))
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Match history</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>Recent face search results and manual verification.</p>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '1rem' }}>
        <input type="checkbox" checked={matchedOnly} onChange={(e) => setMatchedOnly(e.target.checked)} />
        <span style={{ fontSize: '0.9rem' }}>Matches only</span>
      </label>
      {error && <div className="alert alert-danger">{error}</div>}
      {loading && <p style={{ color: 'var(--text-secondary)' }}>Loading…</p>}
      {!loading && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Time</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Confidence</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Matched</th>
                <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Verified</th>
                {(user?.role === 'admin' || user?.role === 'officer') && <th style={{ textAlign: 'left', padding: '0.5rem', fontSize: '0.85rem' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '0.5rem', fontSize: '0.9rem' }}>{new Date(r.created_at).toLocaleString()}</td>
                  <td style={{ padding: '0.5rem' }}>{Math.round(r.confidence)}%</td>
                  <td style={{ padding: '0.5rem' }}>{r.matched ? 'Yes' : 'No'}</td>
                  <td style={{ padding: '0.5rem' }}>{r.verified == null ? '—' : r.verified ? 'Yes' : 'No'}</td>
                  {(user?.role === 'admin' || user?.role === 'officer') && r.matched && (
                    <td style={{ padding: '0.5rem' }}>
                      {r.verified == null ? (
                        <>
                          <button type="button" className="btn btn-primary" style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', marginRight: '0.35rem' }} onClick={() => handleVerify(r.id, true)} disabled={verifyingId === r.id}>Confirm</button>
                          <button type="button" className="btn btn-secondary" style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }} onClick={() => handleVerify(r.id, false)} disabled={verifyingId === r.id}>Reject</button>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{r.verified ? 'Confirmed' : 'Rejected'}</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 && <p style={{ padding: '1rem', color: 'var(--text-secondary)' }}>No records yet.</p>}
        </div>
      )}
    </div>
  )
}
