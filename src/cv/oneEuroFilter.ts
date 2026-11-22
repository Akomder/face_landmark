/** One-Euro Filter (Casiez et al., CHI 2012) — adaptive low-pass for jittery signals. */
const alpha = (cutoff: number, dt: number) => {
  const tau = 1 / (2 * Math.PI * cutoff)
  return 1 / (1 + tau / dt)
}

export interface OneEuroParams {
  minCutoff: number
  beta: number
  dCutoff: number
}

export class OneEuroFilter {
  private xPrev: number | null = null
  private dxPrev = 0
  private tPrev = 0

  filter(x: number, t: number, p: OneEuroParams): number {
    if (this.xPrev === null) {
      this.xPrev = x
      this.tPrev = t
      return x
    }
    const dt = Math.max(1e-3, t - this.tPrev)
    const dx = (x - this.xPrev) / dt
    const aD = alpha(p.dCutoff, dt)
    const dxHat = aD * dx + (1 - aD) * this.dxPrev
    const cutoff = p.minCutoff + p.beta * Math.abs(dxHat)
    const a = alpha(cutoff, dt)
    const xHat = a * x + (1 - a) * this.xPrev
    this.xPrev = xHat
    this.dxPrev = dxHat
    this.tPrev = t
    return xHat
  }

  reset() {
    this.xPrev = null
    this.dxPrev = 0
  }
}

export interface Pt {
  x: number
  y: number
  z: number
}

/** Filters every landmark's x/y/z independently. Time is in seconds. */
export class LandmarkFilter {
  private fs: OneEuroFilter[] = []

  filter(lm: Pt[], tSec: number, p: OneEuroParams): Pt[] {
    while (this.fs.length < lm.length * 3) this.fs.push(new OneEuroFilter())
    return lm.map((pt, i) => ({
      x: this.fs[i * 3].filter(pt.x, tSec, p),
      y: this.fs[i * 3 + 1].filter(pt.y, tSec, p),
      z: this.fs[i * 3 + 2].filter(pt.z, tSec, p),
    }))
  }

  reset() {
    this.fs.forEach((f) => f.reset())
  }
}
