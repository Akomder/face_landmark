import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision'
import { MODEL_URL, WASM_URL } from '../config'

export type Delegate = 'GPU' | 'CPU'

export interface Tracker {
  landmarker: FaceLandmarker
  delegate: Delegate
}

type Fileset = Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>

function create(fileset: Fileset, delegate: Delegate) {
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  })
}

/** Initialises FaceLandmarker on the WebGL GPU delegate, falling back to CPU. */
export async function initFaceLandmarker(): Promise<Tracker> {
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
  try {
    return { landmarker: await create(fileset, 'GPU'), delegate: 'GPU' }
  } catch (e) {
    console.warn('GPU delegate failed, falling back to CPU', e)
    return { landmarker: await create(fileset, 'CPU'), delegate: 'CPU' }
  }
}

export type { FaceLandmarkerResult }
export const TESS = FaceLandmarker.FACE_LANDMARKS_TESSELATION
export const CONTOURS = {
  leftEye: FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
  rightEye: FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
  lips: FaceLandmarker.FACE_LANDMARKS_LIPS,
  leftIris: FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS,
  rightIris: FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS,
}
