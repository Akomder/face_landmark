import { Activity, Cpu, Eye, Gauge, Timer } from 'lucide-react'
import { useMemo } from 'react'
import Panel from './Panel'
import Sparkline from './Sparkline'
import type { Theme } from '../theme'
import type { Settings, Snapshot } from '../types'

const Badge = ({ icon: Icon, children }: { icon: typeof Timer; children: React.ReactNode }) => (
  <span className="pill border-line bg-surface-2 text-fg">
    <Icon size={12} className="text-accent" aria-hidden="true" />
    {children}
  </span>
)

export default function TelemetryPanel({
  snap,
  settings,
  delegate,
  theme,
}: {
  snap: Snapshot
  settings: Settings
  delegate: string | null
  theme: Theme
}) {
  const { frame, history } = snap
  const ear = useMemo(() => history.map((h) => ({ t: h.t, v: h.ear })), [history])
  const mar = useMemo(() => history.map((h) => ({ t: h.t, v: h.mar })), [history])
  const pitch = useMemo(() => history.map((h) => ({ t: h.t, v: h.pitch })), [history])

  return (
    <Panel title="Telemetry" icon={Gauge}>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Badge icon={Timer}>{snap.latencyMs.toFixed(1)} ms</Badge>
          <Badge icon={Activity}>{snap.fps.toFixed(0)} FPS</Badge>
          <Badge icon={Cpu}>{delegate ?? '…'}</Badge>
          {frame && (
            <Badge icon={Eye}>
              blinks {frame.alert.blinks} · yawns {frame.alert.yawns}
            </Badge>
          )}
        </div>
        <Sparkline label="EAR" data={ear} tone="ok" min={0} max={0.45} threshold={settings.earThreshold} value={frame ? frame.avgEar.toFixed(3) : '–'} theme={theme} />
        <Sparkline label="MAR" data={mar} tone="lips" min={0} max={1.2} threshold={settings.marThreshold} value={frame ? frame.mar.toFixed(3) : '–'} theme={theme} />
        <Sparkline label="Head pitch °" data={pitch} tone="accent" min={-45} max={45} threshold={-settings.pitchThreshold} value={frame ? frame.pose.pitch.toFixed(1) : '–'} theme={theme} />
        <div className="grid grid-cols-3 gap-2 text-center">
          {(['pitch', 'yaw', 'roll'] as const).map((k) => (
            <div key={k} className="rounded border border-line bg-surface-2 py-1.5">
              <div className="label-caps">{k}</div>
              <div className="text-base font-bold">{frame ? `${frame.pose[k].toFixed(1)}°` : '–'}</div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  )
}
