import type { AlertState } from './cv/alertEngine'
import type { HeadPose } from './cv/metrics'
import type { Pt } from './cv/oneEuroFilter'

export interface Settings {
  earThreshold: number
  durationSec: number
  minCutoff: number
  beta: number
  marThreshold: number
  yawnSec: number
  pitchThreshold: number
  nodSec: number
  useFilter: boolean
  compare: boolean
  sound: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  earThreshold: 0.2,
  durationSec: 1.5,
  minCutoff: 1.0,
  beta: 0.05,
  marThreshold: 0.6,
  yawnSec: 1.0,
  pitchThreshold: 20,
  nodSec: 1.2,
  useFilter: true,
  compare: false,
  sound: false,
}

export interface Layers {
  tessellation: boolean
  contours: boolean
  vectors: boolean
  axes: boolean
  indices: boolean
}

export const DEFAULT_LAYERS: Layers = {
  tessellation: true,
  contours: true,
  vectors: true,
  axes: true,
  indices: false,
}

export interface Blend {
  name: string
  score: number
}

/** Latest processed frame; shared by reference with the canvas renderer (no React re-render). */
export interface Frame {
  t: number
  w: number
  h: number
  raw: Pt[] | null
  filt: Pt[] | null
  matrix: number[] | null
  blend: Blend[]
  earL: number
  earR: number
  avgEar: number
  mar: number
  pose: HeadPose
  alert: AlertState
}

export interface HistoryPoint {
  t: number
  ear: number
  mar: number
  pitch: number
}

export interface Snapshot {
  frame: Frame | null
  history: HistoryPoint[]
  latencyMs: number
  fps: number
  calibProgress: number
}
