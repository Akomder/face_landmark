import { useCallback, useEffect, useRef, useState } from 'react'
import { SAMPLE_VIDEO_URL } from '../config'

export type SourceKind = 'webcam' | 'sample' | 'file'

/** Manages what feeds the <video> element: webcam stream, sample clip, or a user file. */
export function useVideoSource(videoRef: React.RefObject<HTMLVideoElement>) {
  const [kind, setKind] = useState<SourceKind | null>(null)
  const [error, setError] = useState<string | null>(null)
  const objectUrl = useRef<string | null>(null)

  const cleanup = useCallback(() => {
    const v = videoRef.current
    if (v) {
      const s = v.srcObject as MediaStream | null
      s?.getTracks().forEach((t) => t.stop())
      v.srcObject = null
      v.removeAttribute('src')
      v.load()
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = null
  }, [videoRef])

  const useWebcam = useCallback(async () => {
    setError(null)
    cleanup()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      })
      const v = videoRef.current!
      v.srcObject = stream
      await v.play()
      setKind('webcam')
    } catch (e) {
      setKind(null)
      setError(`Camera unavailable (${e instanceof Error ? e.message : e}). Try the sample video or upload a file.`)
    }
  }, [cleanup, videoRef])

  const playUrl = useCallback(
    async (url: string, k: SourceKind) => {
      setError(null)
      cleanup()
      const v = videoRef.current!
      v.crossOrigin = 'anonymous'
      v.loop = true
      v.src = url
      try {
        await v.play()
        setKind(k)
      } catch (e) {
        setKind(null)
        setError(`Could not play video (${e instanceof Error ? e.message : e}).`)
      }
    },
    [cleanup, videoRef],
  )

  const useSample = useCallback(() => playUrl(SAMPLE_VIDEO_URL, 'sample'), [playUrl])

  const useFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file)
      void playUrl(url, 'file').then(() => {
        objectUrl.current = url
      })
    },
    [playUrl],
  )

  useEffect(() => cleanup, [cleanup])

  return { kind, error, useWebcam, useSample, useFile }
}
