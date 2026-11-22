import { Camera, Film, Upload } from 'lucide-react'
import type { SourceKind } from '../hooks/useVideoSource'

interface Props {
  kind: SourceKind | null
  onWebcam: () => void
  onSample: () => void
  onFile: (f: File) => void
}

export default function SourceSelector({ kind, onWebcam, onSample, onFile }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Video source">
      <button type="button" className="btn" aria-pressed={kind === 'webcam'} onClick={onWebcam}>
        <Camera size={14} aria-hidden="true" /> Webcam
      </button>
      <button type="button" className="btn" aria-pressed={kind === 'sample'} onClick={onSample}>
        <Film size={14} aria-hidden="true" /> Sample video
      </button>
      <label className="btn cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent" data-active={kind === 'file'}>
        <Upload size={14} aria-hidden="true" /> Upload video
        <input
          type="file"
          accept="video/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}
