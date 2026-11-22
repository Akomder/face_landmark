import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  icon?: LucideIcon
  right?: ReactNode
  children: ReactNode
  className?: string
}

/** HUD card: hairline border, small-caps title bar with an accent icon. */
export default function Panel({ title, icon: Icon, right, children, className = '' }: Props) {
  return (
    <section className={`rounded border border-line bg-surface shadow-glow ${className}`}>
      <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-1.5">
        <h2 className="label-caps flex items-center gap-2">
          {Icon && <Icon size={14} className="text-accent" aria-hidden="true" />}
          {title}
        </h2>
        {right}
      </header>
      <div className="p-3">{children}</div>
    </section>
  )
}
