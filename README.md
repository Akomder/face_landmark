# Driver Drowsiness & Attention Monitor

Client-side React 18 + TypeScript + Vite + Tailwind app using MediaPipe `FaceLandmarker`
(478 3D landmarks, 52 blendshapes, 4x4 facial transformation matrix; WebGL GPU delegate with CPU fallback).

```
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc --noEmit + vite build
```

WASM is loaded from jsDelivr (`@mediapipe/tasks-vision@1.2.3/wasm`) and the model from
`storage.googleapis.com/mediapipe-models/...` (see `src/config.ts`). Use **Webcam**, **Sample video**
(public clip, `SAMPLE_VIDEO_URL`) or **Upload video** if no camera is available.

## Pipeline (`src/cv/`)
| File | Role |
|---|---|
| `faceLandmarker.ts` | Model lifecycle, GPU→CPU fallback, contour/tessellation constants |
| `oneEuroFilter.ts` | One-Euro filter per landmark coordinate (min cutoff + beta sliders) |
| `metrics.ts` | EAR = (‖p2−p6‖+‖p3−p5‖)/(2‖p1−p4‖) (L `[33,160,158,133,153,144]`, R `[362,385,387,263,373,380]`); MAR = ‖13−14‖/‖78−308‖; pitch/yaw/roll from the matrix (YXZ Euler). Distances use pixel space. |
| `alertEngine.ts` | Alert only if EAR < threshold for > duration (default 1.5 s); blinks (<1.5 s) are counted, not alerted. Also prolonged yawn (MAR > 0.6 for 1 s) and head nod (pitch < −20° for 1.2 s). |
| `calibration.ts` | 2 s neutral sampling → threshold = 0.75 × baseline EAR |
| `audio.ts` | Optional Web Audio chime (speaker button) |

## UI
- **Monitor**: mirrored canvas with toggleable layers (tessellation, eye/mouth/iris contours, EAR/MAR lines, 3D pose axes at landmark 1), sparklines (EAR, MAR, pitch; 10 s), latency/FPS badges, sliders, calibration.
- **Mesh Inspector**: hover/click landmarks to read raw vs filtered x,y,z; index labels; top blendshapes; transformation matrix.
- *Compare raw vs filtered* draws raw points red and filtered points green.

## Design tokens (Cockpit HUD)
All styling reads CSS variables defined at the top of `src/index.css`; `tailwind.config.js` maps them to utilities
(`bg-surface`, `text-accent`, `border-line`, `font-display`, `shadow-glow`…). The canvas overlay reads the same variables
at runtime through `src/theme.ts` (`color('mesh', 0.4)`), so editing a token re-skins the whole app.

| Token | Dark | Light | Used for |
|---|---|---|---|
| `--c-bg` | `5 9 13` | `226 237 242` | Page background |
| `--c-surface` / `--c-surface-2` | `10 20 26` / `14 30 38` | `255 255 255` / `236 245 249` | Cards / inset tiles |
| `--c-line` / `--c-line-strong` | `18 72 90` / `0 150 175` | `150 185 198` / `0 109 134` | Hairlines / corner brackets |
| `--c-fg` / `--c-muted` | `214 245 255` / `138 178 192` | `8 28 36` / `58 90 104` | Text |
| `--c-accent` / `--c-on-accent` | `0 229 255` / `3 24 29` | `0 109 134` / `255 255 255` | Primary accent, text on accent |
| `--c-ok` `--c-warn` `--c-alert` | `57 255 136` `255 191 36` `255 59 92` | `8 108 58` `140 82 0` `196 22 52` | Status colours |
| `--c-alert-bg` / `--c-alert-fg` | `52 8 20` / `255 214 222` | `255 228 233` / `120 6 28` | Alert banner |
| `--c-mesh` `--c-eye` `--c-lips` `--c-iris` `--c-axis-x/y/z` | cyan, green, pink, amber, red/green/blue | same | Canvas overlay (drawn over video) |
| `--radius` | `2px` | | Corner radius |
| `--glow`, `--glow-alert`, `--scanline` | | | Glow shadows, scanline strength |
| `--font-mono` / `--font-display` | JetBrains Mono / Rajdhani | | Numerics and body / headings |

Colours are `R G B` triplets so Tailwind can apply alpha. Theme choice is saved in `localStorage` (`dm-theme`) and falls back to `prefers-color-scheme`.
Fonts are self-hosted via `@fontsource/*` (works offline).
