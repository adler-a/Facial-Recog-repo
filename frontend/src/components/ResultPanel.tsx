import type { MatchResult } from '../api/client'

type Props = {
  result: MatchResult | null
  loading: boolean
  error: string | null
  imageData?: string  // Base64 image data to display
}

export default function ResultPanel({ result, loading, error, imageData }: Props) {
  if (loading) {
    return (
      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Result</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Analyzing face…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Result</h3>
        <div className="alert alert-danger">{error}</div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Result</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Capture or upload a face to run a search.</p>
      </div>
    )
  }

  const confidencePercent = Math.round(result.confidence)
  const hasValidMatch = confidencePercent > 0 && result.profile
  
  const alertClass =
    result.profile?.alert_level === 'critical'
      ? 'alert-critical'
      : result.profile?.alert_level === 'high'
        ? 'alert-danger'
        : result.matched
          ? 'alert-warning'
          : 'alert-success'

  return (
    <div className="card">
      <h3 style={{ marginBottom: '0.75rem' }}>Match result</h3>
      {imageData && (
        <img
          src={imageData}
          alt="Processed face"
          style={{
            width: '100%',
            maxHeight: 300,
            borderRadius: 4,
            marginBottom: '1rem',
            objectFit: 'contain',
          }}
        />
      )}
      <div className={hasValidMatch ? `alert ${alertClass}` : 'alert alert-success'} style={{ marginBottom: '1rem' }}>
        {hasValidMatch ? (
          <>Potential match: {result.profile?.full_name} — {confidencePercent}% confidence</>
        ) : (
          <>No match found (confidence {confidencePercent}%)</>
        )}
      </div>
      <dl style={{ display: 'grid', gap: '0.5rem', fontSize: '0.9rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Confidence</dt>
          <dd>{confidencePercent}%</dd>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Distance</dt>
          <dd>{result.distance.toFixed(4)}</dd>
        </div>
        {hasValidMatch && (
          <>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Name</dt>
              <dd>{result.profile.full_name}</dd>
            </div>
            {result.profile.aliases && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Aliases</dt>
                <dd>{result.profile.aliases}</dd>
              </div>
            )}
            {result.profile.nationality && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Nationality</dt>
                <dd>{result.profile.nationality}</dd>
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Alert level</dt>
              <dd>
                <span className={`badge badge-${result.profile.alert_level}`}>
                  {result.profile.alert_level}
                </span>
              </dd>
            </div>
            {result.profile.charges && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <dt style={{ color: 'var(--text-secondary)', minWidth: 100 }}>Charges</dt>
                <dd>{result.profile.charges}</dd>
              </div>
            )}
          </>
        )}
      </dl>
    </div>
  )
}
