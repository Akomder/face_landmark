import type { Pt } from './oneEuroFilter'

export const LEFT_EYE = [33, 160, 158, 133, 153, 144] as const
export const RIGHT_EYE = [362, 385, 387, 263, 373, 380] as const
export const MOUTH = [13, 14, 78, 308] as const // upper inner, lower inner, left corner, right corner
export const NOSE_TIP = 1

export interface Size {
  w: number
  h: number
}

const dist = (a: Pt, b: Pt, s: Size) => Math.hypot((a.x - b.x) * s.w, (a.y - b.y) * s.h)

/** EAR = (|p2-p6| + |p3-p5|) / (2 |p1-p4|), computed in pixel space. */
export function ear(lm: Pt[], idx: readonly number[], s: Size): number {
  const [p1, p2, p3, p4, p5, p6] = idx.map((i) => lm[i])
  return (dist(p2, p6, s) + dist(p3, p5, s)) / (2 * dist(p1, p4, s) + 1e-6)
}

/** MAR = inner-lip opening / mouth width. */
export function mar(lm: Pt[], s: Size): number {
  const [up, lo, l, r] = MOUTH.map((i) => lm[i])
  return dist(up, lo, s) / (dist(l, r, s) + 1e-6)
}

export interface HeadPose {
  pitch: number
  yaw: number
  roll: number
}

/**
 * Euler angles (deg) from MediaPipe's column-major 4x4 facial transformation matrix (YXZ order).
 * Pitch > 0 = looking up, pitch < 0 = nodding down.
 */
export function headPose(m: ArrayLike<number>): HeadPose {
  const R = (r: number, c: number) => m[c * 4 + r]
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  const toDeg = 180 / Math.PI
  return {
    pitch: Math.asin(-clamp(R(1, 2))) * toDeg,
    yaw: Math.atan2(R(0, 2), R(2, 2)) * toDeg,
    roll: Math.atan2(R(1, 0), R(1, 1)) * toDeg,
  }
}
