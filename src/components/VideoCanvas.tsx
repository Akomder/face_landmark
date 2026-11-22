import { useEffect, useRef } from 'react'
import { CONTOURS, TESS } from '../cv/faceLandmarker'
import { LEFT_EYE, MOUTH, NOSE_TIP, RIGHT_EYE } from '../cv/metrics'
import type { Pt } from '../cv/oneEuroFilter'
import { color } from '../theme'
import type { Frame, Layers, Settings } from '../types'

interface Props {
  videoRef: React.RefObject<HTMLVideoElement>
  frameRef: React.MutableRefObject<Frame | null>
  layers: Layers
  settings: Settings
  inspector: boolean
  hovered: number | null
  pinned: number[]
  onHover: (i: number | null) => void
  onPin: (i: number) => void
}

type Conn = { start: number; end: number }

const KEY_INDEX_SET = new Set<number>([...LEFT_EYE, ...RIGHT_EYE, ...MOUTH, NOSE_TIP])

export default function VideoCanvas(p: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const props = useRef(p)
  props.current = p

  useEffect(() => {
    let raf = 0
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const canvas = canvasRef.current
      const video = p.videoRef.current
      if (!canvas || !video || video.videoWidth === 0) return
      const { layers, settings, frameRef, inspector, hovered, pinned } = props.current
      const W = video.videoWidth
      const H = video.videoHeight
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      const ctx = canvas.getContext('2d')!
      const k = W / 640 // scale line widths / fonts to the video resolution

      ctx.save()
      ctx.translate(W, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, W, H)
      ctx.restore()

      const label = (text: string, x: number, y: number, fill: string, size = 13) => {
        ctx.font = `700 ${Math.round(size * k)}px 'JetBrains Mono', monospace`
        ctx.lineWidth = 3 * k
        ctx.strokeStyle = 'rgb(0 0 0 / 0.75)' // halo keeps text legible over any video
        ctx.strokeText(text, x, y)
        ctx.fillStyle = fill
        ctx.fillText(text, x, y)
      }

      const f = frameRef.current
      if (!f) {
        label('NO FACE DETECTED', 12 * k, 24 * k, color('warn'), 14)
        return
      }
      const lm: Pt[] = (settings.useFilter ? f.filt : f.raw) ?? []
      const X = (q: Pt) => (1 - q.x) * W
      const Y = (q: Pt) => q.y * H
      const lw = Math.max(1, k)

      const strokeConns = (conns: Conn[], stroke: string, width: number) => {
        ctx.beginPath()
        for (const c of conns) {
          const a = lm[c.start]
          const b = lm[c.end]
          if (!a || !b) continue
          ctx.moveTo(X(a), Y(a))
          ctx.lineTo(X(b), Y(b))
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.stroke()
      }

      if (layers.tessellation) strokeConns(TESS as Conn[], color('mesh', 0.4), lw * 0.6)

      if (layers.contours) {
        strokeConns(CONTOURS.leftEye as Conn[], color('eye'), lw * 1.6)
        strokeConns(CONTOURS.rightEye as Conn[], color('eye'), lw * 1.6)
        strokeConns(CONTOURS.lips as Conn[], color('lips'), lw * 1.6)
        strokeConns(CONTOURS.leftIris as Conn[], color('iris'), lw * 1.6)
        strokeConns(CONTOURS.rightIris as Conn[], color('iris'), lw * 1.6)
      }

      if (layers.vectors) {
        const closed = f.avgEar < settings.earThreshold
        const line = (a: number, b: number, stroke: string) => {
          ctx.beginPath()
          ctx.moveTo(X(lm[a]), Y(lm[a]))
          ctx.lineTo(X(lm[b]), Y(lm[b]))
          ctx.strokeStyle = stroke
          ctx.lineWidth = lw * 1.6
          ctx.stroke()
        }
        const eyeCol = closed ? color('alert') : color('ok')
        for (const e of [LEFT_EYE, RIGHT_EYE]) {
          line(e[1], e[5], eyeCol)
          line(e[2], e[4], eyeCol)
          line(e[0], e[3], color('fg', 0.9))
        }
        const yawning = f.mar > settings.marThreshold
        line(MOUTH[0], MOUTH[1], yawning ? color('alert') : color('lips'))
        line(MOUTH[2], MOUTH[3], color('fg', 0.9))
        const lp = lm[LEFT_EYE[0]]
        const rp = lm[RIGHT_EYE[0]]
        label(f.earR.toFixed(2), X(lp) - 4 * k, Y(lp) - 14 * k, eyeCol, 12)
        label(f.earL.toFixed(2), X(rp) - 30 * k, Y(rp) - 14 * k, eyeCol, 12)
        const mp = lm[MOUTH[1]]
        label(`MAR ${f.mar.toFixed(2)}`, X(mp) - 30 * k, Y(mp) + 40 * k, yawning ? color('alert') : color('lips'), 12)
      }

      if (settings.compare && f.raw && f.filt) {
        const r = Math.max(1.4, lw * 1.5)
        for (let i = 0; i < f.raw.length; i++) {
          ctx.fillStyle = color('alert')
          ctx.fillRect(X(f.raw[i]) - r / 2, Y(f.raw[i]) - r / 2, r, r)
          ctx.fillStyle = color('ok')
          ctx.fillRect(X(f.filt[i]) - r / 2, Y(f.filt[i]) - r / 2, r, r)
        }
      }

      if (layers.axes && f.matrix) {
        const o = lm[NOSE_TIP]
        const ox = X(o)
        const oy = Y(o)
        const len = W * 0.12
        const m = f.matrix
        const axis = (col: number, stroke: string, name: string) => {
          const dx = -m[col * 4] * len
          const dy = -m[col * 4 + 1] * len
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(ox + dx, oy + dy)
          ctx.strokeStyle = stroke
          ctx.lineWidth = lw * 3
          ctx.stroke()
          label(name, ox + dx * 1.1, oy + dy * 1.1, stroke, 14)
        }
        axis(0, color('axis-x'), 'X')
        axis(1, color('axis-y'), 'Y')
        axis(2, color('axis-z'), 'Z')
      }

      if (inspector) {
        if (layers.indices) {
          for (const i of KEY_INDEX_SET) label(String(i), X(lm[i]) + 3 * k, Y(lm[i]) - 3 * k, color('warn'), 9)
        }
        const mark = (i: number, stroke: string, withCoords: boolean) => {
          const q = lm[i]
          if (!q) return
          ctx.beginPath()
          ctx.arc(X(q), Y(q), lw * 5, 0, Math.PI * 2)
          ctx.strokeStyle = stroke
          ctx.lineWidth = lw * 2
          ctx.stroke()
          const text = withCoords ? `#${i}  ${q.x.toFixed(3)}, ${q.y.toFixed(3)}, ${q.z.toFixed(3)}` : `#${i}`
          label(text, X(q) + 10 * k, Y(q) - 8 * k, stroke, 12)
        }
        pinned.forEach((i) => mark(i, color('accent'), false))
        if (hovered !== null) mark(hovered, color('warn'), true)
      }
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const nearest = (e: React.MouseEvent<HTMLCanvasElement>): number | null => {
    const f = p.frameRef.current
    const c = canvasRef.current
    if (!f || !c) return null
    const rect = c.getBoundingClientRect()
    const mx = ((e.clientX - rect.left) / rect.width) * f.w
    const my = ((e.clientY - rect.top) / rect.height) * f.h
    const lm = (p.settings.useFilter ? f.filt : f.raw) ?? []
    let best = -1
    let bd = Infinity
    for (let i = 0; i < lm.length; i++) {
      const d = Math.hypot((1 - lm[i].x) * f.w - mx, lm[i].y * f.h - my)
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best >= 0 && bd < f.w * 0.04 ? best : null
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live video with facial landmark overlay"
      className={`block h-auto w-full rounded bg-black ${p.inspector ? 'cursor-crosshair' : ''}`}
      onMouseMove={p.inspector ? (e) => p.onHover(nearest(e)) : undefined}
      onMouseLeave={p.inspector ? () => p.onHover(null) : undefined}
      onClick={
        p.inspector
          ? (e) => {
              const i = nearest(e)
              if (i !== null) p.onPin(i)
            }
          : undefined
      }
    />
  )
}
