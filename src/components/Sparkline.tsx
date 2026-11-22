import { useEffect, useRef } from 'react'
import { HISTORY_SECONDS } from '../config'

interface Props {
  label: string
  data: { t: number; v: number }[]
  color: string
  min: number
  max: number
  threshold?: number
  value: string
}

export default function Sparkline({ label, data, color, min, max, threshold, value }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    if (c.width !== w * dpr) {
      c.width = w * dpr
      c.height = h * dpr
    }
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const y = (v: number) => h - ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (h - 4) - 2
    if (threshold !== undefined) {
      ctx.setLineDash([4, 3])
      ctx.strokeStyle = 'rgba(248,113,113,0.8)'
      ctx.beginPath()
      ctx.moveTo(0, y(threshold))
      ctx.lineTo(w, y(threshold))
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (data.length < 2) return
    const tEnd = data[data.length - 1].t
    ctx.beginPath()
    data.forEach((d, i) => {
      const x = w - ((tEnd - d.t) / HISTORY_SECONDS) * w
      if (i === 0) ctx.moveTo(x, y(d.v))
      else ctx.lineTo(x, y(d.v))
    })
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.stroke()
  }, [data, color, min, max, threshold])

  return (
    <div className="rounded-md bg-slate-900 border border-slate-800 p-2">
      <div className="flex justify-between text-xs text-slate-400">
        <span>{label} · last {HISTORY_SECONDS}s</span>
        <span className="font-mono text-slate-100">{value}</span>
      </div>
      <canvas ref={ref} className="w-full h-14" />
    </div>
  )
}
