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
