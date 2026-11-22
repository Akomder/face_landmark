let ctx: AudioContext | null = null
let last = 0

/** Two-note chime via Web Audio; rate-limited to once per 1.5 s. */
export function chime() {
  const now = performance.now()
  if (now - last < 1500) return
  last = now
  try {
    ctx ??= new AudioContext()
    const c = ctx
    if (c.state === 'suspended') void c.resume()
    const t0 = c.currentTime
    ;[880, 660].forEach((f, i) => {
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const s = t0 + i * 0.22
      g.gain.setValueAtTime(0.0001, s)
      g.gain.exponentialRampToValueAtTime(0.25, s + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2)
      o.connect(g).connect(c.destination)
      o.start(s)
      o.stop(s + 0.22)
    })
  } catch {
    /* audio unavailable */
  }
}
