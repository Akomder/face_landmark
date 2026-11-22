import { ScanSearch, X } from 'lucide-react'
import { useMemo } from 'react'
import Panel from './Panel'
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
    <Panel title="Mesh inspector" icon={ScanSearch}>
      <div className="space-y-4 text-xs">
        <p className="text-muted">
          {frame ? `${frame.raw?.length ?? 0} landmarks · ${frame.blend.length} blendshapes. ` : ''}
          Hover a point to read it; click to pin.
        </p>

        {ids.length === 0 && <p className="text-muted">No landmark selected.</p>}
        {frame && ids.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[300px]">
              <thead className="text-left text-muted">
                <tr>
                  <th className="pr-2 font-medium">#</th>
                  <th className="pr-2 font-medium">raw x, y, z</th>
                  <th className="pr-2 font-medium">filtered x, y, z</th>
                  <th>
                    <span className="sr-only">Unpin</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ids.map((i) => {
                  const r = frame.raw?.[i]
                  const f = frame.filt?.[i]
                  return (
                    <tr key={i} className={i === hovered ? 'text-warn' : 'text-accent'}>
                      <td className="pr-2 font-bold">{i}</td>
                      <td className="pr-2">{r ? `${fmt(r.x)}, ${fmt(r.y)}, ${fmt(r.z)}` : '–'}</td>
                      <td className="pr-2">{f ? `${fmt(f.x)}, ${fmt(f.y)}, ${fmt(f.z)}` : '–'}</td>
                      <td>
                        {pinned.includes(i) && (
                          <button type="button" onClick={() => onUnpin(i)} aria-label={`Unpin landmark ${i}`} className="rounded p-0.5 hover:text-alert">
                            <X size={12} aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div>
          <h3 className="label-caps mb-1.5">Top blendshapes (of 52)</h3>
          <ul className="space-y-1">
            {top.map((b) => (
              <li key={b.name} className="flex items-center gap-2">
                <span className="w-28 shrink-0 truncate text-muted sm:w-36" title={b.name}>
                  {b.name}
                </span>
                <div className="h-2 flex-1 rounded-sm bg-surface-2 ring-1 ring-line" role="presentation">
                  <div className="h-2 rounded-sm bg-accent" style={{ width: `${Math.min(100, b.score * 100)}%` }} />
                </div>
                <span className="w-10 text-right font-bold">{b.score.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>

        {frame?.matrix && (
          <div>
            <h3 className="label-caps mb-1.5">Facial transformation matrix (4×4)</h3>
            <div className="grid grid-cols-4 gap-1 text-[11px]">
              {[0, 1, 2, 3].flatMap((r) =>
                [0, 1, 2, 3].map((c) => (
                  <span key={`${r}${c}`} className="rounded-sm border border-line bg-surface-2 px-1 py-0.5 text-right">
                    {frame.matrix![c * 4 + r].toFixed(3)}
                  </span>
                )),
              )}
            </div>
          </div>
        )}
      </div>
    </Panel>
  )
}
