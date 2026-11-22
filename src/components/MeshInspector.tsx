import { X } from 'lucide-react'
import { useMemo } from 'react'
import type { Frame } from '../types'

interface Props {
  frame: Frame | null
  hovered: number | null
  pinned: number[]
  onUnpin: (i: number) => void
}

const fmt = (n: number) => n.toFixed(4)

export default function MeshInspector({ frame, hovered, pinned, onUnpin }: Props) {
  const top = useMemo(
    () =>
      frame
        ? frame.blend
            .filter((b) => b.name !== '_neutral')
            .sort((a, b) => b.score - a.score)
            .slice(0, 10)
        : [],
    [frame],
  )
  const ids = hovered !== null ? [hovered, ...pinned.filter((p) => p !== hovered)] : pinned

  return (
    <section className="space-y-3 rounded-md bg-slate-900 border border-slate-800 p-3 text-xs">
      <h3 className="text-sm font-semibold">Mesh Inspector</h3>
      <p className="text-slate-400">
        {frame ? `${frame.raw?.length ?? 0} landmarks · ${frame.blend.length} blendshapes. ` : ''}
        Hover a point to read it; click to pin.
      </p>

      {ids.length === 0 && <p className="text-slate-500">No landmark selected.</p>}
      {frame && ids.length > 0 && (
        <table className="w-full font-mono">
          <thead className="text-slate-400">
            <tr>
              <th className="text-left">#</th>
              <th className="text-left">raw x,y,z</th>
              <th className="text-left">filt x,y,z</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {ids.map((i) => {
              const r = frame.raw?.[i]
              const f = frame.filt?.[i]
              return (
                <tr key={i} className={i === hovered ? 'text-amber-300' : 'text-sky-300'}>
                  <td>{i}</td>
                  <td>{r ? `${fmt(r.x)}, ${fmt(r.y)}, ${fmt(r.z)}` : '–'}</td>
                  <td>{f ? `${fmt(f.x)}, ${fmt(f.y)}, ${fmt(f.z)}` : '–'}</td>
                  <td>
                    {pinned.includes(i) && (
                      <button onClick={() => onUnpin(i)} aria-label={`unpin ${i}`}>
                        <X size={12} />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      <div>
        <h4 className="mb-1 font-semibold text-slate-300">Top blendshapes (of 52)</h4>
        {top.map((b) => (
          <div key={b.name} className="flex items-center gap-2">
            <span className="w-36 truncate text-slate-400">{b.name}</span>
            <div className="h-2 flex-1 rounded bg-slate-800">
              <div className="h-2 rounded bg-sky-500" style={{ width: `${Math.min(100, b.score * 100)}%` }} />
            </div>
            <span className="w-10 text-right font-mono">{b.score.toFixed(2)}</span>
          </div>
        ))}
      </div>

      {frame?.matrix && (
        <div>
          <h4 className="mb-1 font-semibold text-slate-300">Facial transformation matrix (4×4)</h4>
          <div className="grid grid-cols-4 gap-1 font-mono text-[11px]">
            {[0, 1, 2, 3].flatMap((r) =>
              [0, 1, 2, 3].map((c) => (
                <span key={`${r}${c}`} className="rounded bg-slate-800 px-1 py-0.5 text-right">
                  {frame.matrix![c * 4 + r].toFixed(3)}
                </span>
              )),
            )}
          </div>
        </div>
      )}
    </section>
  )
}
