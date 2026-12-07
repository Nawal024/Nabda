/**
 * غلاف حول MediaPipe Pose Landmarker.
 * يعمل بالكامل داخل المتصفح (WASM + GPU) — لا يُرسل أي إطار من الكاميرا لأي خادم.
 */
import { FilesetResolver, PoseLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';

const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe`;
const LOCAL_MODEL = `${import.meta.env.BASE_URL}models/pose_landmarker_lite.task`;
const REMOTE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

/** أرقام النقاط في موديل BlazePose. */
export const LM = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
} as const;

const VISIBLE = 0.5;

export interface PoseFrame {
  landmarks: NormalizedLandmark[] | null;
  /** الإشارة العمودية التي تغذّي كاشف الضغطات، أو null إذا لم تظهر اليدان. */
  signal: number | null;
  handsVisible: boolean;
  shouldersVisible: boolean;
}

const EMPTY: PoseFrame = { landmarks: null, signal: null, handsVisible: false, shouldersVisible: false };

async function modelPath(): Promise<string> {
  try {
    const res = await fetch(LOCAL_MODEL, { method: 'HEAD' });
    const type = res.headers.get('content-type') ?? '';
    if (res.ok && !type.includes('text/html')) return LOCAL_MODEL;
  } catch {
    /* نستخدم النسخة البعيدة */
  }
  return REMOTE_MODEL;
}

export class PoseTracker {
  private landmarker: PoseLandmarker | null = null;
  private lastTs = -1;

  async init(): Promise<void> {
    if (this.landmarker) return;
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const modelAssetPath = await modelPath();
    const create = (delegate: 'GPU' | 'CPU') =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    try {
      this.landmarker = await create('GPU');
    } catch {
      this.landmarker = await create('CPU');
    }
  }

  get ready(): boolean {
    return this.landmarker !== null;
  }

  /** يحلل إطار الفيديو الحالي. آمن للاستدعاء في كل requestAnimationFrame. */
  track(video: HTMLVideoElement, now: number): PoseFrame {
    if (!this.landmarker || video.readyState < 2) return EMPTY;
    const ts = Math.max(now, this.lastTs + 1); // MediaPipe يشترط وقتًا متزايدًا
    this.lastTs = ts;
    const result = this.landmarker.detectForVideo(video, ts);
    const lm = result.landmarks[0];
    if (!lm) return EMPTY;

    const seen = (i: number) => (lm[i]?.visibility ?? 0) >= VISIBLE;
    const wrists = [LM.leftWrist, LM.rightWrist].filter(seen);
    const shoulders = [LM.leftShoulder, LM.rightShoulder].filter(seen);
    const avgY = (ids: number[]) => ids.reduce((sum, i) => sum + lm[i].y, 0) / ids.length;

    // الرسغان هما الإشارة الأساسية؛ الكتفان تتحركان مع كل ضغطة فنستخدمهما احتياطًا.
    const signal = wrists.length ? avgY(wrists) : shoulders.length ? avgY(shoulders) : null;

    return {
      landmarks: lm,
      signal,
      handsVisible: wrists.length > 0,
      shouldersVisible: shoulders.length > 0,
    };
  }

  close(): void {
    this.landmarker?.close();
    this.landmarker = null;
  }
}
