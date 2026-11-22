import { useCallback, useEffect, useRef, useState } from 'react'
import { Gauge, ScanFace } from 'lucide-react'
import VideoCanvas from './components/VideoCanvas'
import TelemetryPanel from './components/TelemetryPanel'
import ControlsPanel from './components/ControlsPanel'
import AlertBanner from './components/AlertBanner'
import SourceSelector from './components/SourceSelector'
import MeshInspector from './components/MeshInspector'
import StatusPill, { type AppStatus } from './components/StatusPill'
import ThemeToggle from './components/ThemeToggle'
import { useFaceTracking } from './hooks/useFaceTracking'
import { useVideoSource } from './hooks/useVideoSource'
import { useTheme } from './theme'
import { DEFAULT_LAYERS, DEFAULT_SETTINGS, type Layers, type Settings } from './types'

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [layers, setLayers] = useState<Layers>(DEFAULT_LAYERS)
  const [mode, setMode] = useState<'monitor' | 'inspector'>('monitor')
  const [baseline, setBaseline] = useState<number | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number[]>([])
  const { theme, toggle } = useTheme()

  const source = useVideoSource(videoRef)
  const onCalibrated = useCallback((r: { baseline: number; threshold: number }) => {
    setBaseline(r.baseline)
    setSettings((s) => ({ ...s, earThreshold: r.threshold }))
  }, [])
  const { status, delegate, error, snap, frameRef, calibrate } = useFaceTracking({ videoRef, settings, onCalibrated })
  const inspector = mode === 'inspector'

  const drowsy = snap.frame?.alert.drowsy ?? false
  useEffect(() => {
    document.title = drowsy ? '🚨 DROWSY — Driver Monitor' : 'Driver Drowsiness & Attention Monitor'
  }, [drowsy])

  const appStatus: AppStatus =
    status === 'loading' ? 'loading' : status === 'error' ? 'error' : !source.kind ? 'idle' : drowsy ? 'alert' : snap.frame ? 'live' : 'no-face'

  return (
    <div className="mx-auto max-w-[1680px] px-4 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <ScanFace className="shrink-0 text-accent" size={26} aria-hidden="true" />
          <h1 className="font-display text-xl font-bold uppercase leading-none tracking-[0.14em] sm:text-2xl">
            Driver monitor
            <span className="ml-2 hidden font-mono text-xs font-normal normal-case tracking-normal text-muted md:inline">drowsiness &amp; attention</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={appStatus} />
          <div className="flex rounded border border-line bg-surface-2 p-0.5" role="group" aria-label="Mode">
            {(['monitor', 'inspector'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className="rounded px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted transition-colors hover:text-fg aria-pressed:bg-accent aria-pressed:text-on-accent"
              >
                {m === 'monitor' ? 'Monitor' : 'Mesh inspector'}
              </button>
            ))}
          </div>
          <ThemeToggle theme={theme} onToggle={toggle} />
        </div>
      </header>

      {/* Always visible: sticks to the top on small screens while the page scrolls */}
      <div className="sticky top-0 z-30 -mx-4 mb-3 bg-bg/95 px-4 py-2 backdrop-blur-sm lg:static lg:mx-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <AlertBanner alert={snap.frame?.alert ?? null} />
      </div>

      {status === 'error' && (
        <p role="alert" className="mb-3 rounded border border-alert bg-alert-bg p-3 text-sm text-alert-fg">
          Failed to initialise FaceLandmarker: {error}
        </p>
      )}
      {source.error && (
        <p role="alert" className="mb-3 rounded border border-warn p-3 text-sm text-warn">
          {source.error}
        </p>
      )}
      {status === 'loading' && <p className="mb-3 text-xs text-muted">Loading MediaPipe WASM and the face model from the CDN…</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <main className="min-w-0 space-y-3">
          <SourceSelector kind={source.kind} onWebcam={source.useWebcam} onSample={source.useSample} onFile={source.useFile} />
          <div className="brackets scanlines relative rounded" data-alert={drowsy}>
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
              <div className="absolute inset-0 z-[1] flex items-center justify-center rounded bg-bg/85 px-4 text-center text-muted">
                <span className="flex items-center gap-2 font-display text-base uppercase tracking-widest">
                  <Gauge size={18} aria-hidden="true" /> Choose a video source to start
                </span>
              </div>
            )}
          </div>
        </main>

        <aside className="min-w-0 space-y-3">
          <TelemetryPanel snap={snap} settings={settings} delegate={delegate} theme={theme} />
          {inspector && <MeshInspector frame={snap.frame} hovered={hovered} pinned={pinned} onUnpin={(i) => setPinned((p) => p.filter((x) => x !== i))} />}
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
