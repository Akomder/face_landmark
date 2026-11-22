import { Crosshair, Volume2, VolumeX } from 'lucide-react'
import type { Layers, Settings } from '../types'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step, unit = '', onChange }: SliderProps) {
  return (
    <label className="block text-xs text-slate-300">
      <div className="flex justify-between">
        <span>{label}</span>
        <span className="font-mono text-slate-100">
          {value.toFixed(step < 0.01 ? 3 : 2)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

interface Props {
  settings: Settings
  setSettings: (s: Settings) => void
  layers: Layers
  setLayers: (l: Layers) => void
  calibrate: () => void
  calibProgress: number
  baseline: number | null
  inspector: boolean
}

export default function ControlsPanel({
  settings,
  setSettings,
  layers,
  setLayers,
  calibrate,
  calibProgress,
  baseline,
  inspector,
}: Props) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings({ ...settings, [k]: v })
  const lay = <K extends keyof Layers>(k: K, v: boolean) => setLayers({ ...layers, [k]: v })
  const calibrating = calibProgress > 0 && calibProgress < 1

  return (
    <section className="space-y-3 rounded-md bg-slate-900 border border-slate-800 p-3">
      <h3 className="text-sm font-semibold">Controls</h3>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        <Toggle label="Tessellation" checked={layers.tessellation} onChange={(v) => lay('tessellation', v)} />
        <Toggle label="Eye/Mouth/Iris" checked={layers.contours} onChange={(v) => lay('contours', v)} />
        <Toggle label="EAR/MAR vectors" checked={layers.vectors} onChange={(v) => lay('vectors', v)} />
        <Toggle label="Pose axes" checked={layers.axes} onChange={(v) => lay('axes', v)} />
        {inspector && <Toggle label="Index labels" checked={layers.indices} onChange={(v) => lay('indices', v)} />}
        <Toggle label="One-Euro filter" checked={settings.useFilter} onChange={(v) => set('useFilter', v)} />
        <Toggle label="Compare raw (red) vs filtered (green)" checked={settings.compare} onChange={(v) => set('compare', v)} />
      </div>

      <Slider label="EAR threshold" value={settings.earThreshold} min={0.1} max={0.35} step={0.005} onChange={(v) => set('earThreshold', v)} />
      <Slider label="Alert duration" value={settings.durationSec} min={0.5} max={4} step={0.1} unit=" s" onChange={(v) => set('durationSec', v)} />
      <Slider label="One-Euro min cutoff" value={settings.minCutoff} min={0.05} max={5} step={0.05} unit=" Hz" onChange={(v) => set('minCutoff', v)} />
      <Slider label="One-Euro beta" value={settings.beta} min={0} max={1} step={0.005} onChange={(v) => set('beta', v)} />
      <Slider label="MAR yawn threshold" value={settings.marThreshold} min={0.3} max={1} step={0.01} onChange={(v) => set('marThreshold', v)} />
      <Slider label="Nod threshold (down)" value={settings.pitchThreshold} min={5} max={40} step={1} unit="°" onChange={(v) => set('pitchThreshold', v)} />

      <div className="flex items-center gap-2">
        <button
          onClick={calibrate}
          disabled={calibrating}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-60 px-3 py-1.5 text-sm font-medium"
        >
          <Crosshair size={14} />
          {calibrating ? `Calibrating… ${Math.round(calibProgress * 100)}%` : 'Calibrate Baseline (2 s)'}
        </button>
        <button
          onClick={() => set('sound', !settings.sound)}
          title="Toggle alert chime"
          className={`rounded px-2 py-1.5 ${settings.sound ? 'bg-emerald-600' : 'bg-slate-700'}`}
        >
          {settings.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>
      {baseline !== null && (
        <p className="text-xs text-slate-400">
          Baseline open-eye EAR {baseline.toFixed(3)} → threshold set to 75% ({settings.earThreshold.toFixed(3)}). Keep eyes open and look at the camera while calibrating.
        </p>
      )}
    </section>
  )
}
