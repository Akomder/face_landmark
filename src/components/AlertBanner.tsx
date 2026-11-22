import { AlertTriangle, CheckCircle2, ScanFace } from 'lucide-react'
import type { AlertState } from '../cv/alertEngine'

const TEXT = {
  eyes: 'Eyes closed too long',
  yawn: 'Prolonged yawning',
  nod: 'Head nodding down',
} as const

export default function AlertBanner({ alert }: { alert: AlertState | null }) {
  if (alert?.drowsy) {
    return (
      <div
        role="alert"
        data-alert="true"
        className="brackets alert-glow flex items-center gap-3 rounded border border-alert bg-alert-bg px-4 py-3 text-alert-fg"
      >
        <AlertTriangle size={22} aria-hidden="true" className="shrink-0" />
        <p className="font-display text-lg font-bold uppercase leading-tight tracking-wider">
          Drowsiness alert
          <span className="block font-mono text-xs font-medium normal-case tracking-normal">
            {alert.reasons.map((r) => TEXT[r]).join(' · ')}
          </span>
        </p>
      </div>
    )
  }
  const Icon = alert ? CheckCircle2 : ScanFace
  return (
    <div className="brackets flex items-center gap-3 rounded border border-line bg-surface px-4 py-3">
      <Icon size={20} aria-hidden="true" className={`shrink-0 ${alert ? 'text-ok' : 'text-muted'}`} />
      <p className="font-display text-base font-semibold uppercase tracking-wider">
        {alert ? 'Driver attentive' : 'Waiting for a face'}
        {alert && (
          <span className="ml-3 font-mono text-xs font-normal normal-case tracking-normal text-muted">
            eyes closed {alert.eyeClosedSec.toFixed(1)} s
          </span>
        )}
      </p>
    </div>
  )
}
