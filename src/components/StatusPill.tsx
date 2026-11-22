import { AlertTriangle, Loader2, Radio, ScanFace, VideoOff, XCircle } from 'lucide-react'

export type AppStatus = 'live' | 'loading' | 'no-face' | 'alert' | 'idle' | 'error'

const MAP = {
  live: { label: 'Live', cls: 'border-ok text-ok', Icon: Radio },
  loading: { label: 'Model loading', cls: 'border-accent text-accent', Icon: Loader2 },
  'no-face': { label: 'No face', cls: 'border-warn text-warn', Icon: ScanFace },
  alert: { label: 'Alert', cls: 'border-alert bg-alert-bg text-alert-fg', Icon: AlertTriangle },
  idle: { label: 'No source', cls: 'border-line text-muted', Icon: VideoOff },
  error: { label: 'Error', cls: 'border-alert text-alert-fg bg-alert-bg', Icon: XCircle },
} as const

/** Small status pill: icon + text, never colour alone. */
export default function StatusPill({ status }: { status: AppStatus }) {
  const { label, cls, Icon } = MAP[status]
  return (
    <span className={`pill ${cls}`} role="status" aria-live="polite">
      <Icon size={12} aria-hidden="true" className={status === 'loading' ? 'motion-safe:animate-spin' : ''} />
      {label}
    </span>
  )
}
