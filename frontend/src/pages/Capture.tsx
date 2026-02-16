import { useState, useCallback } from 'react'
import CameraCapture from '../components/CameraCapture'
import ResultPanel from '../components/ResultPanel'
import { api } from '../api/client'
import type { MatchResult } from '../api/client'

export default function Capture() {
  const [result, setResult] = useState<MatchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imageData, setImageData] = useState<string | null>(null)

  const processImage = async (blob: Blob) => {
    setError(null)
    setLoading(true)
    setResult(null)
    try {
      // Convert blob to data URL for display
      const reader = new FileReader()
      reader.onloadend = async () => {
        setImageData(reader.result as string)
        const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' })
        try {
          const data = await api.face.process(file)
          setResult(data)
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Search failed')
        } finally {
          setLoading(false)
        }
      }
      reader.readAsDataURL(blob)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image')
      setLoading(false)
    }
  }

  const handleCapture = useCallback(async (blob: Blob) => {
    await processImage(blob)
  }, [])

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      processImage(file)
      e.target.value = ''
    },
    []
  )

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Face search</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
        Use the live camera to capture a face or upload an image to search against the wanted database.
      </p>
      <div className="capture-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '1.5rem' }}>
        <div>
          <CameraCapture onCapture={handleCapture} disabled={loading} />
          <div className="card" style={{ marginTop: '1rem' }}>
            <label htmlFor="upload-face" className="btn btn-secondary" style={{ display: 'inline-block', marginBottom: 0 }}>
              Upload image
            </label>
            <input
              id="upload-face"
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              disabled={loading}
              style={{ position: 'absolute', width: 0, height: 0, opacity: 0 }}
            />
          </div>
        </div>
        <div>
          <ResultPanel result={result} loading={loading} error={error} imageData={imageData ?? undefined} />
        </div>
      </div>
    </div>
  )
}
