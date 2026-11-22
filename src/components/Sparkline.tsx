import { useEffect, useRef } from 'react'
import { HISTORY_SECONDS } from '../config'
import { color, type ColorName, type Theme } from '../theme'

interface Props {
  label: string
  data: { t: number; v: number }[]
  tone: ColorName
  min: number
  max: number
  threshold?: number
  value: string
  theme: Theme
}

export default function Sparkline({ label, data, tone, min, max, threshold, value, theme }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
    }
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const y = (v: number) => h - ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (h - 6) - 3

    ctx.strokeStyle = color('line', 0.6)
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(0, (h / 4) * i)
      ctx.lineTo(w, (h / 4) * i)
    }
    ctx.stroke()

    if (threshold !== undefined) {
      ctx.setLineDash([4, 3])
      ctx.strokeStyle = color('alert')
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
    ctx.strokeStyle = color(tone)
    ctx.lineWidth = 1.75
    ctx.stroke()
  }, [data, tone, min, max, threshold, theme])

  return (
    <div className="rounded border border-line bg-surface-2 p-2">
      <div className="flex items-baseline justify-between">
        <span className="label-caps">
          {label} <span className="font-mono normal-case tracking-normal">· {HISTORY_SECONDS}s</span>
        </span>
        <span className="text-lg font-bold leading-none text-fg">{value}</span>
      </div>
      <canvas ref={ref} className="mt-1 h-14 w-full" role="img" aria-label={`${label} over the last ${HISTORY_SECONDS} seconds, current ${value}`} />
    </div>
  )
}
