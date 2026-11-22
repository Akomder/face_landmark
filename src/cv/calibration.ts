/** Records neutral open-eye EAR samples for a fixed window, then returns a personalised threshold. */
export class Calibrator {
  private samples: number[] = []
  private start = 0
  active = false
  constructor(public durationSec = 2) {}

  begin(t: number) {
    this.samples = []
    this.start = t
    this.active = true
  }

  progress(t: number) {
    return this.active ? Math.min(1, (t - this.start) / this.durationSec) : 0
  }

  /** Returns the result when the window ends, else null. */
  push(t: number, avgEar: number): { baseline: number; threshold: number } | null {
    if (!this.active) return null
    this.samples.push(avgEar)
    if (t - this.start < this.durationSec) return null
    this.active = false
    // Median of the upper half ignores frames where the user blinked during calibration.
    const s = [...this.samples].sort((a, b) => a - b)
    const upper = s.slice(Math.floor(s.length / 2))
    const baseline = upper[Math.floor(upper.length / 2)] ?? 0.3
    return { baseline, threshold: +(baseline * 0.75).toFixed(3) }
  }
}
