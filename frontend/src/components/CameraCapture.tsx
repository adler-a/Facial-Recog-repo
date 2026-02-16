import { useRef, useState, useCallback, useEffect } from 'react'

type Props = {
  onCapture: (blob: Blob) => void
  disabled?: boolean
}

export default function CameraCapture({ onCapture, disabled }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  const startCamera = useCallback(async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setReady(true)
      }
    } catch (e) {
      setError('Camera access denied or unavailable.')
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setReady(false)
  }, [])

  useEffect(() => {
    startCamera()
    return () => stopCamera()
  }, [startCamera, stopCamera])

  const capture = useCallback(() => {
    if (!videoRef.current || !streamRef.current || disabled) return
    const video = videoRef.current
    const w = video.videoWidth
    const h = video.videoHeight
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, w, h)
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(blob)
      },
      'image/jpeg',
      0.92
    )
  }, [onCapture, disabled])

  return (
    <div className="card">
      <h3 style={{ marginBottom: '0.75rem' }}>Live camera</h3>
      {error && <div className="alert alert-warning">{error}</div>}
      <div
        style={{
          position: 'relative',
          background: 'var(--bg-primary)',
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          aspectRatio: '4/3',
          maxWidth: 640,
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: ready ? 'block' : 'none' }}
        />
        {!ready && !error && (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Starting camera…
          </div>
        )}
      </div>
      <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
        <button type="button" className="btn btn-primary" onClick={capture} disabled={!ready || disabled}>
          Capture & search
        </button>
        <button type="button" className="btn btn-secondary" onClick={startCamera} disabled={disabled}>
          Restart camera
        </button>
      </div>
    </div>
  )
}
