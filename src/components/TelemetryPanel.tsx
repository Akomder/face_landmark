import { Activity, Cpu, Eye, Timer } from 'lucide-react'
import { useMemo } from 'react'
import Sparkline from './Sparkline'
import type { Settings, Snapshot } from '../types'

export default function TelemetryPanel({
  snap,
  settings,
  delegate,
}: {
  snap: Snapshot
  settings: Settings
  delegate: string | null
}) {
  const { frame, history } = snap
  const ear = useMemo(() => history.map((h) => ({ t: h.t, v: h.ear })), [history])
  const mar = useMemo(() => history.map((h) => ({ t: h.t, v: h.mar })), [history])
  const pitch = useMemo(() => history.map((h) => ({ t: h.t, v: h.pitch })), [history])

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-1 font-mono">
          <Timer size={12} /> {snap.latencyMs.toFixed(1)} ms
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-1 font-mono">
          <Activity size={12} /> {snap.fps.toFixed(0)} FPS
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-1 font-mono">
          <Cpu size={12} /> {delegate ?? '…'}
        </span>
        {frame && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-1 font-mono">
            <Eye size={12} /> blinks {frame.alert.blinks} · yawns {frame.alert.yawns}
          </span>
        )}
      </div>
      <Sparkline
        label="EAR"
        data={ear}
        color="#a3e635"
        min={0}
        max={0.45}
        threshold={settings.earThreshold}
        value={frame ? frame.avgEar.toFixed(3) : '–'}
      />
      <Sparkline
        label="MAR"
        data={mar}
        color="#f0abfc"
        min={0}
        max={1.2}
        threshold={settings.marThreshold}
        value={frame ? frame.mar.toFixed(3) : '–'}
      />
      <Sparkline
        label="Head pitch (°)"
        data={pitch}
        color="#38bdf8"
        min={-45}
        max={45}
        threshold={-settings.pitchThreshold}
        value={frame ? frame.pose.pitch.toFixed(1) : '–'}
      />
      {frame && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
          {(['pitch', 'yaw', 'roll'] as const).map((k) => (
            <div key={k} className="rounded bg-slate-900 border border-slate-800 py-1">
              <div className="text-slate-400">{k}</div>
              {frame.pose[k].toFixed(1)}°
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
