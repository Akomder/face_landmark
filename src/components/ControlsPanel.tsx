import { Crosshair, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react'
import { useId } from 'react'
import Panel from './Panel'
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
  const id = useId()
  const text = `${value.toFixed(step < 0.01 ? 3 : step < 1 ? 2 : 0)}${unit}`
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <label htmlFor={id} className="text-muted">
          {label}
        </label>
        <output htmlFor={id} className="font-bold text-fg">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer select-none items-start gap-2 text-xs">
      <input type="checkbox" className="mt-0.5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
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

export default function ControlsPanel({ settings, setSettings, layers, setLayers, calibrate, calibProgress, baseline, inspector }: Props) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings({ ...settings, [k]: v })
  const lay = <K extends keyof Layers>(k: K, v: boolean) => setLayers({ ...layers, [k]: v })
  const calibrating = calibProgress > 0 && calibProgress < 1

  return (
    <Panel title="Controls" icon={SlidersHorizontal}>
      <div className="space-y-4">
        <fieldset>
          <legend className="label-caps mb-1.5">Layers</legend>
          <div className="grid grid-cols-1 gap-x-3 gap-y-1.5 min-[420px]:grid-cols-2">
            <Toggle label="Tessellation" checked={layers.tessellation} onChange={(v) => lay('tessellation', v)} />
            <Toggle label="Eye / mouth / iris" checked={layers.contours} onChange={(v) => lay('contours', v)} />
            <Toggle label="EAR / MAR vectors" checked={layers.vectors} onChange={(v) => lay('vectors', v)} />
            <Toggle label="Pose axes" checked={layers.axes} onChange={(v) => lay('axes', v)} />
            {inspector && <Toggle label="Index labels" checked={layers.indices} onChange={(v) => lay('indices', v)} />}
            <Toggle label="One-Euro filter" checked={settings.useFilter} onChange={(v) => set('useFilter', v)} />
            <Toggle label="Compare raw vs filtered" checked={settings.compare} onChange={(v) => set('compare', v)} />
          </div>
          {settings.compare && <p className="mt-1.5 text-xs text-muted">Raw points are drawn in the alert colour, filtered points in the OK colour.</p>}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="label-caps mb-1.5">Detection</legend>
          <Slider label="EAR threshold" value={settings.earThreshold} min={0.1} max={0.35} step={0.005} onChange={(v) => set('earThreshold', v)} />
          <Slider label="Alert duration" value={settings.durationSec} min={0.5} max={4} step={0.1} unit=" s" onChange={(v) => set('durationSec', v)} />
          <Slider label="MAR yawn threshold" value={settings.marThreshold} min={0.3} max={1} step={0.01} onChange={(v) => set('marThreshold', v)} />
          <Slider label="Nod threshold (down)" value={settings.pitchThreshold} min={5} max={40} step={1} unit="°" onChange={(v) => set('pitchThreshold', v)} />
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="label-caps mb-1.5">One-Euro filter</legend>
          <Slider label="Min cutoff" value={settings.minCutoff} min={0.05} max={5} step={0.05} unit=" Hz" onChange={(v) => set('minCutoff', v)} />
          <Slider label="Beta" value={settings.beta} min={0} max={1} step={0.005} onChange={(v) => set('beta', v)} />
        </fieldset>

        <div className="flex items-center gap-2">
          <button type="button" className="btn-primary flex-1" onClick={calibrate} disabled={calibrating}>
            <Crosshair size={14} aria-hidden="true" />
            {calibrating ? `Calibrating… ${Math.round(calibProgress * 100)}%` : 'Calibrate baseline (2 s)'}
          </button>
          <button
            type="button"
            className="btn !px-2.5 !py-2"
            aria-pressed={settings.sound}
            aria-label={settings.sound ? 'Mute alert chime' : 'Enable alert chime'}
            title="Toggle alert chime"
            onClick={() => set('sound', !settings.sound)}
          >
            {settings.sound ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
          </button>
        </div>
        {baseline !== null && (
          <p className="text-xs text-muted">
            Baseline open-eye EAR {baseline.toFixed(3)} → threshold {settings.earThreshold.toFixed(3)} (75%). Keep your eyes open and look at the camera while calibrating.
          </p>
        )}
      </div>
    </Panel>
  )
}
