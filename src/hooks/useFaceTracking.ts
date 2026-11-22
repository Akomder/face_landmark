import { useCallback, useEffect, useRef, useState } from 'react'
import { initFaceLandmarker, type Delegate } from '../cv/faceLandmarker'
import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import { LandmarkFilter } from '../cv/oneEuroFilter'
import { ear, headPose, LEFT_EYE, mar, RIGHT_EYE } from '../cv/metrics'
import { AlertEngine } from '../cv/alertEngine'
import { Calibrator } from '../cv/calibration'
import { chime } from '../cv/audio'
import { startTicker } from '../cv/ticker'
import { HISTORY_SECONDS } from '../config'
import type { Frame, HistoryPoint, Settings, Snapshot } from '../types'

export type Status = 'loading' | 'ready' | 'error'

interface Opts {
  videoRef: React.RefObject<HTMLVideoElement>
  settings: Settings
  onCalibrated: (r: { baseline: number; threshold: number }) => void
}

export function useFaceTracking({ videoRef, settings, onCalibrated }: Opts) {
  const [status, setStatus] = useState<Status>('loading')
  const [delegate, setDelegate] = useState<Delegate | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [snap, setSnap] = useState<Snapshot>({ frame: null, history: [], latencyMs: 0, fps: 0, calibProgress: 0 })

  const frameRef = useRef<Frame | null>(null)
  const settingsRef = useRef(settings)
  const onCalRef = useRef(onCalibrated)
  const calibrator = useRef(new Calibrator(2))
  const calibRequested = useRef(false)
  settingsRef.current = settings
  onCalRef.current = onCalibrated

  const calibrate = useCallback(() => {
    calibRequested.current = true
  }, [])

  useEffect(() => {
    let cancelled = false
    let stopTicker: (() => void) | null = null
    let busy = false
    let landmarker: FaceLandmarker | null = null

    const filter = new LandmarkFilter()
    const engine = new AlertEngine()
    const history: HistoryPoint[] = []
    let lastVideoTime = -1
    let lastTs = 0
    let lastProcessed = 0
    let fps = 0
    let latency = 0
    let lastSnap = 0
    let hadFace = false

    const loop = () => {
      if (busy) return
      const video = videoRef.current
      if (!landmarker || !video || video.readyState < 2 || video.videoWidth === 0) return
      if (video.currentTime === lastVideoTime) return
      lastVideoTime = video.currentTime
      busy = true
      try {
        process(video)
      } finally {
        busy = false
      }
    }

    const process = (video: HTMLVideoElement) => {
      if (!landmarker) return

      const nowMs = performance.now()
      const ts = Math.max(nowMs, lastTs + 1)
      lastTs = ts
      const t = nowMs / 1000
      const s = settingsRef.current

      const t0 = performance.now()
      const res = landmarker.detectForVideo(video, ts)
      latency = latency ? latency * 0.9 + (performance.now() - t0) * 0.1 : performance.now() - t0
      if (lastProcessed) {
        const inst = 1000 / Math.max(1, nowMs - lastProcessed)
        fps = fps ? fps * 0.9 + inst * 0.1 : inst
      }
      lastProcessed = nowMs

      const size = { w: video.videoWidth, h: video.videoHeight }
      const raw = res.faceLandmarks[0] ?? null

      if (raw) {
        hadFace = true
        const pts = raw.map((p) => ({ x: p.x, y: p.y, z: p.z }))
        const filt = filter.filter(pts, t, { minCutoff: s.minCutoff, beta: s.beta, dCutoff: 1 })
        const src = s.useFilter ? filt : pts
        const earL = ear(src, LEFT_EYE, size)
        const earR = ear(src, RIGHT_EYE, size)
        const avgEar = (earL + earR) / 2
        const marV = mar(src, size)
        const m = res.facialTransformationMatrixes?.[0]?.data
        const matrix = m ? Array.from(m) : null
        const pose = matrix ? headPose(matrix) : { pitch: 0, yaw: 0, roll: 0 }

        if (calibRequested.current) {
          calibRequested.current = false
          calibrator.current.begin(t)
        }
        const cal = calibrator.current.push(t, avgEar)
        if (cal) onCalRef.current(cal)

        const alert = engine.update(t, avgEar, marV, pose.pitch, {
          earThreshold: s.earThreshold,
          durationSec: s.durationSec,
          marThreshold: s.marThreshold,
          yawnSec: s.yawnSec,
          pitchThreshold: s.pitchThreshold,
          nodSec: s.nodSec,
        })
        if (alert.drowsy && s.sound) chime()

        const blend = (res.faceBlendshapes?.[0]?.categories ?? []).map((c) => ({
          name: c.categoryName,
          score: c.score,
        }))
        frameRef.current = { t, w: size.w, h: size.h, raw: pts, filt, matrix, blend, earL, earR, avgEar, mar: marV, pose, alert }
        history.push({ t, ear: avgEar, mar: marV, pitch: pose.pitch })
      } else {
        if (hadFace) {
          engine.reset()
          filter.reset()
          hadFace = false
        }
        frameRef.current = null
      }
      while (history.length && t - history[0].t > HISTORY_SECONDS) history.shift()

      if (nowMs - lastSnap > 66) {
        lastSnap = nowMs
        setSnap({
          frame: frameRef.current,
          history: history.slice(),
          latencyMs: latency,
          fps,
          calibProgress: calibrator.current.progress(t),
        })
      }
    }

    initFaceLandmarker()
      .then((tr) => {
        if (cancelled) {
          tr.landmarker.close()
          return
        }
        landmarker = tr.landmarker
        setDelegate(tr.delegate)
        setStatus('ready')
        stopTicker = startTicker(loop, 33)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : String(e))
        setStatus('error')
      })

    return () => {
      cancelled = true
      stopTicker?.()
      landmarker?.close()
    }
  }, [videoRef])

  return { status, delegate, error, snap, frameRef, calibrate }
}
