export interface AlertParams {
  earThreshold: number
  durationSec: number
  marThreshold: number
  yawnSec: number
  pitchThreshold: number // degrees of downward nod
  nodSec: number
}

export type AlertReason = 'eyes' | 'yawn' | 'nod'

export interface AlertState {
  drowsy: boolean
  reasons: AlertReason[]
  eyeClosedSec: number
  yawnSec: number
  nodSec: number
  blinks: number
  yawns: number
}

/** Stateful temporal logic: short closures (150–300 ms) are blinks; only sustained ones alert. */
export class AlertEngine {
  private eyeStart: number | null = null
  private yawnStart: number | null = null
  private nodStart: number | null = null
  private blinks = 0
  private yawns = 0
  private yawnCounted = false

  update(t: number, avgEar: number, marV: number, pitch: number, p: AlertParams): AlertState {
    let eyeClosedSec = 0
    if (avgEar < p.earThreshold) {
      if (this.eyeStart === null) this.eyeStart = t
      eyeClosedSec = t - this.eyeStart
    } else if (this.eyeStart !== null) {
      const d = t - this.eyeStart
      if (d >= 0.05 && d < p.durationSec) this.blinks++
      this.eyeStart = null
    }

    let yawnSec = 0
    if (marV > p.marThreshold) {
      if (this.yawnStart === null) this.yawnStart = t
      yawnSec = t - this.yawnStart
      if (yawnSec > p.yawnSec && !this.yawnCounted) {
        this.yawns++
        this.yawnCounted = true
      }
    } else {
      this.yawnStart = null
      this.yawnCounted = false
    }

    let nodSec = 0
    if (pitch < -p.pitchThreshold) {
      if (this.nodStart === null) this.nodStart = t
      nodSec = t - this.nodStart
    } else this.nodStart = null

    const reasons: AlertReason[] = []
    if (eyeClosedSec > p.durationSec) reasons.push('eyes')
    if (yawnSec > p.yawnSec) reasons.push('yawn')
    if (nodSec > p.nodSec) reasons.push('nod')
    return {
      drowsy: reasons.length > 0,
      reasons,
      eyeClosedSec,
      yawnSec,
      nodSec,
      blinks: this.blinks,
      yawns: this.yawns,
    }
  }

  /** Call when no face is visible so stale timers don't carry over. */
  reset() {
    this.eyeStart = this.yawnStart = this.nodStart = null
    this.yawnCounted = false
  }
}
