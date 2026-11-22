import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { AlertState } from '../cv/alertEngine'

const TEXT = {
  eyes: 'Eyes closed too long',
  yawn: 'Prolonged yawning',
  nod: 'Head nodding down',
} as const

export default function AlertBanner({ alert }: { alert: AlertState | null }) {
  if (alert?.drowsy) {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-3 font-semibold animate-pulse">
        <AlertTriangle size={20} />
        DROWSINESS ALERT — {alert.reasons.map((r) => TEXT[r]).join(' · ')}
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2 rounded-lg bg-emerald-900/60 border border-emerald-700 px-4 py-3 text-emerald-200">
      <CheckCircle2 size={20} />
      {alert
        ? `Alert · eyes closed ${alert.eyeClosedSec.toFixed(1)}s`
        : 'Waiting for a face…'}
    </div>
  )
}
