import { useCallback, useEffect, useRef, useState } from 'react'
import { Gauge, Loader2, ScanFace } from 'lucide-react'
import VideoCanvas from './components/VideoCanvas'
import TelemetryPanel from './components/TelemetryPanel'
import ControlsPanel from './components/ControlsPanel'
import AlertBanner from './components/AlertBanner'
import SourceSelector from './components/SourceSelector'
import MeshInspector from './components/MeshInspector'
import { useFaceTracking } from './hooks/useFaceTracking'
import { useVideoSource } from './hooks/useVideoSource'
import { DEFAULT_LAYERS, DEFAULT_SETTINGS, type Layers, type Settings } from './types'

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [layers, setLayers] = useState<Layers>(DEFAULT_LAYERS)
  const [mode, setMode] = useState<'monitor' | 'inspector'>('monitor')
  const [baseline, setBaseline] = useState<number | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number[]>([])

  const source = useVideoSource(videoRef)
  const onCalibrated = useCallback((r: { baseline: number; threshold: number }) => {
    setBaseline(r.baseline)
    setSettings((s) => ({ ...s, earThreshold: r.threshold }))
  }, [])
  const { status, delegate, error, snap, frameRef, calibrate } = useFaceTracking({ videoRef, settings, onCalibrated })
  const inspector = mode === 'inspector'

  // Surface alerts in the tab title so they're visible while the tab is in the background.
  const drowsy = snap.frame?.alert.drowsy ?? false
  useEffect(() => {
    document.title = drowsy ? '🚨 DROWSY — Driver Monitor' : 'Driver Drowsiness & Attention Monitor'
  }, [drowsy])

  return (
    <div className="mx-auto max-w-7xl p-4 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ScanFace className="text-sky-400" />
          <h1 className="text-lg font-semibold">Driver Drowsiness &amp; Attention Monitor</h1>
        </div>
        <div className="flex rounded-md bg-slate-800 p-0.5 text-sm">
          {(['monitor', 'inspector'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded px-3 py-1 ${mode === m ? 'bg-sky-600' : 'text-slate-300'}`}
            >
              {m === 'monitor' ? 'Monitor' : 'Mesh Inspector'}
            </button>
          ))}
        </div>
      </header>

      {status === 'loading' && (
        <p className="flex items-center gap-2 text-sm text-slate-300">
          <Loader2 className="animate-spin" size={16} /> Loading MediaPipe WASM + face model from CDN…
        </p>
      )}
      {status === 'error' && <p className="rounded bg-red-900/60 p-3 text-sm">Failed to initialise FaceLandmarker: {error}</p>}
      {source.error && <p className="rounded bg-amber-900/50 p-3 text-sm">{source.error}</p>}

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <main className="space-y-3">
          <SourceSelector kind={source.kind} onWebcam={source.useWebcam} onSample={source.useSample} onFile={source.useFile} />
          <AlertBanner alert={snap.frame?.alert ?? null} />
          <div className="relative">
            <video ref={videoRef} playsInline muted className="hidden" />
            <VideoCanvas
              videoRef={videoRef}
              frameRef={frameRef}
              layers={layers}
              settings={settings}
              inspector={inspector}
              hovered={hovered}
              pinned={pinned}
              onHover={setHovered}
              onPin={(i) => setPinned((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
            />
            {!source.kind && (
              <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-900/80 text-slate-300">
                <span className="flex items-center gap-2">
                  <Gauge size={18} /> Choose a video source to start
                </span>
              </div>
            )}
          </div>
        </main>

        <aside className="space-y-3">
          <TelemetryPanel snap={snap} settings={settings} delegate={delegate} />
          {inspector && (
            <MeshInspector
              frame={snap.frame}
              hovered={hovered}
              pinned={pinned}
              onUnpin={(i) => setPinned((p) => p.filter((x) => x !== i))}
            />
          )}
          <ControlsPanel
            settings={settings}
            setSettings={setSettings}
            layers={layers}
            setLayers={setLayers}
            calibrate={calibrate}
            calibProgress={snap.calibProgress}
            baseline={baseline}
            inspector={inspector}
          />
        </aside>
      </div>
    </div>
  )
}
