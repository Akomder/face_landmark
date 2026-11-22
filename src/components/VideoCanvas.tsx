import { useEffect, useRef } from 'react'
import { CONTOURS, TESS } from '../cv/faceLandmarker'
import { LEFT_EYE, MOUTH, NOSE_TIP, RIGHT_EYE } from '../cv/metrics'
import type { Pt } from '../cv/oneEuroFilter'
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
      // Mirrored video
      ctx.save()
      ctx.translate(W, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, W, H)
      ctx.restore()

      const f = frameRef.current
      if (!f) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'
        ctx.fillRect(0, 0, W, 36)
        ctx.fillStyle = '#fbbf24'
        ctx.font = '16px sans-serif'
        ctx.fillText('No face detected', 12, 24)
        return
      }
      const lm: Pt[] = (settings.useFilter ? f.filt : f.raw) ?? []
      const X = (q: Pt) => (1 - q.x) * W
      const Y = (q: Pt) => q.y * H
      const lw = Math.max(1, W / 640)

      const strokeConns = (conns: Conn[], color: string, width: number) => {
        ctx.beginPath()
        for (const c of conns) {
          const a = lm[c.start]
          const b = lm[c.end]
          if (!a || !b) continue
          ctx.moveTo(X(a), Y(a))
          ctx.lineTo(X(b), Y(b))
        }
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
      }

      if (layers.tessellation) strokeConns(TESS as Conn[], 'rgba(56,189,248,0.35)', lw * 0.6)

      if (layers.contours) {
        strokeConns(CONTOURS.leftEye as Conn[], '#34d399', lw * 1.6)
        strokeConns(CONTOURS.rightEye as Conn[], '#34d399', lw * 1.6)
        strokeConns(CONTOURS.lips as Conn[], '#f472b6', lw * 1.6)
        strokeConns(CONTOURS.leftIris as Conn[], '#facc15', lw * 1.6)
        strokeConns(CONTOURS.rightIris as Conn[], '#facc15', lw * 1.6)
      }

      if (layers.vectors) {
        const closed = f.avgEar < settings.earThreshold
        const line = (a: number, b: number, color: string) => {
          ctx.beginPath()
          ctx.moveTo(X(lm[a]), Y(lm[a]))
          ctx.lineTo(X(lm[b]), Y(lm[b]))
          ctx.strokeStyle = color
          ctx.lineWidth = lw * 1.5
          ctx.stroke()
        }
        const eyeCol = closed ? '#f87171' : '#a3e635'
        for (const e of [LEFT_EYE, RIGHT_EYE]) {
          line(e[1], e[5], eyeCol)
          line(e[2], e[4], eyeCol)
          line(e[0], e[3], '#e2e8f0')
        }
        line(MOUTH[0], MOUTH[1], f.mar > settings.marThreshold ? '#f87171' : '#f0abfc')
        line(MOUTH[2], MOUTH[3], '#e2e8f0')
        ctx.font = `${Math.round(14 * (W / 640))}px monospace`
        ctx.fillStyle = eyeCol
        const lp = lm[LEFT_EYE[0]]
        const rp = lm[RIGHT_EYE[0]]
        ctx.fillText(f.earR.toFixed(2), X(lp) - 4 * lw, Y(lp) - 14 * lw)
        ctx.fillText(f.earL.toFixed(2), X(rp) - 30 * lw, Y(rp) - 14 * lw)
        ctx.fillStyle = '#f0abfc'
        const mp = lm[MOUTH[1]]
        ctx.fillText(`MAR ${f.mar.toFixed(2)}`, X(mp) - 30 * lw, Y(mp) + 40 * lw)
      }

      if (settings.compare && f.raw && f.filt) {
        const r = Math.max(1.2, lw * 1.4)
        for (let i = 0; i < f.raw.length; i++) {
          ctx.fillStyle = '#ef4444'
          ctx.fillRect(X(f.raw[i]) - r / 2, Y(f.raw[i]) - r / 2, r, r)
          ctx.fillStyle = '#22c55e'
          ctx.fillRect(X(f.filt[i]) - r / 2, Y(f.filt[i]) - r / 2, r, r)
        }
      }

      if (layers.axes && f.matrix) {
        const o = lm[NOSE_TIP]
        const ox = X(o)
        const oy = Y(o)
        const len = W * 0.12
        const m = f.matrix
        const axis = (col: number, color: string, label: string) => {
          // column-major: column `col` = m[col*4 .. col*4+2]; screen: x mirrored, y flipped
          const dx = -m[col * 4] * len
          const dy = -m[col * 4 + 1] * len
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(ox + dx, oy + dy)
          ctx.strokeStyle = color
          ctx.lineWidth = lw * 3
          ctx.stroke()
          ctx.fillStyle = color
          ctx.font = `bold ${Math.round(14 * (W / 640))}px sans-serif`
          ctx.fillText(label, ox + dx * 1.1, oy + dy * 1.1)
        }
        axis(0, '#ef4444', 'X')
        axis(1, '#22c55e', 'Y')
        axis(2, '#3b82f6', 'Z')
      }

      if (inspector) {
        if (layers.indices) {
          ctx.font = `${Math.round(10 * (W / 640))}px monospace`
          ctx.fillStyle = '#fde68a'
          for (const i of KEY_INDEX_SET) ctx.fillText(String(i), X(lm[i]) + 3, Y(lm[i]) - 3)
        }
        const mark = (i: number, color: string) => {
          const q = lm[i]
          if (!q) return
          ctx.beginPath()
          ctx.arc(X(q), Y(q), lw * 5, 0, Math.PI * 2)
          ctx.strokeStyle = color
          ctx.lineWidth = lw * 2
          ctx.stroke()
          ctx.fillStyle = color
          ctx.font = `bold ${Math.round(13 * (W / 640))}px monospace`
          ctx.fillText(`#${i}`, X(q) + 10 * lw, Y(q) - 8 * lw)
        }
        pinned.forEach((i) => mark(i, '#38bdf8'))
        if (hovered !== null) mark(hovered, '#fbbf24')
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
      className={`w-full h-auto rounded-lg bg-black ${p.inspector ? 'cursor-crosshair' : ''}`}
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
