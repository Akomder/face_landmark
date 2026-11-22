import { Camera, Film, Upload } from 'lucide-react'
import type { SourceKind } from '../hooks/useVideoSource'

interface Props {
  kind: SourceKind | null
  onWebcam: () => void
  onSample: () => void
  onFile: (f: File) => void
}

export default function SourceSelector({ kind, onWebcam, onSample, onFile }: Props) {
  const btn = (active: boolean) =>
    `inline-flex items-center gap-1 rounded px-3 py-1.5 text-sm ${active ? 'bg-sky-600' : 'bg-slate-800 hover:bg-slate-700'}`
  return (
    <div className="flex flex-wrap gap-2">
      <button className={btn(kind === 'webcam')} onClick={onWebcam}>
        <Camera size={14} /> Webcam
      </button>
      <button className={btn(kind === 'sample')} onClick={onSample}>
        <Film size={14} /> Sample video
      </button>
      <label className={`${btn(kind === 'file')} cursor-pointer`}>
        <Upload size={14} /> Upload video
        <input
          type="file"
          accept="video/*"
          className="hidden"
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
