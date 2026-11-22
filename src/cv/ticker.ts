/**
 * Background-safe ticker. requestAnimationFrame is paused for hidden tabs and main-thread
 * timers are throttled to ~1 Hz, but timers inside a dedicated Worker keep firing, so the
 * worker posts a message every `intervalMs` and we run the callback on the main thread
 * (MediaPipe needs the DOM video element / WebGL context there).
 * Falls back to setInterval if Workers are unavailable.
 */
export function startTicker(cb: () => void, intervalMs = 33): () => void {
  try {
    const src = `let id=setInterval(()=>postMessage(0),${intervalMs});onmessage=()=>{clearInterval(id);close()}`
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
    const worker = new Worker(url)
    worker.onmessage = () => cb()
    return () => {
      worker.postMessage('stop')
      worker.terminate()
      URL.revokeObjectURL(url)
    }
  } catch {
    const id = window.setInterval(cb, intervalMs)
    return () => window.clearInterval(id)
  }
}
