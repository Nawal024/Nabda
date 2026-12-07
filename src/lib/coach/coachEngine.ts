/**
 * محرّك المدرّب: يربط الكاميرا ← موديل الوضعية ← كاشف الضغطات ← المسجّل ← الصوت.
 * كلاس عادي خارج React، والواجهة تقرأ حالته عبر useSyncExternalStore (انظري hooks/useCoach.ts).
 */
import { CompressionDetector, type Compression } from '../pose/compressionDetector';
import { LM, PoseTracker, type PoseFrame } from '../pose/poseTracker';
import { Metronome } from '../audio/metronome';
import type { Voice } from '../audio/voice';
import type { VoiceKey } from '../../i18n/ar';
import { PAUSE_MS, RATE_MAX, RATE_MIN, SWAP_EVERY_MS, SessionRecorder, type Mode, type SessionSummary } from '../session/session';

export type CameraStatus = 'idle' | 'loading' | 'ready' | 'denied';
export type Cue = 'start' | 'faster' | 'slower' | 'good' | 'dontStop' | 'handsLost';
export type InputSource = 'camera' | 'manual';

export interface CoachState {
  camera: CameraStatus;
  input: InputSource;
  handsVisible: boolean;
  shouldersVisible: boolean;
  running: boolean;
  mode: Mode | null;
  rate: number;
  count: number;
  correctPct: number;
  cue: Cue;
  elapsedMs: number;
  /** يزيد مع كل ضغطة — تستخدمه الواجهة لتحريك المؤشر. */
  pulse: number;
  /** عدد مرات بلوغ دقيقتين — تغيّره يعني «اعرض تنبيه التبديل». */
  swaps: number;
}

const INITIAL: CoachState = {
  camera: 'idle',
  input: 'camera',
  handsVisible: false,
  shouldersVisible: false,
  running: false,
  mode: null,
  rate: 0,
  count: 0,
  correctPct: 0,
  cue: 'start',
  elapsedMs: 0,
  pulse: 0,
  swaps: 0,
};

const HANDS_LOST_MS = 1500;
const SKELETON: [number, number][] = [
  [LM.leftShoulder, LM.rightShoulder],
  [LM.leftShoulder, LM.leftElbow],
  [LM.leftElbow, LM.leftWrist],
  [LM.rightShoulder, LM.rightElbow],
  [LM.rightElbow, LM.rightWrist],
  [LM.leftShoulder, LM.leftHip],
  [LM.rightShoulder, LM.rightHip],
  [LM.leftHip, LM.rightHip],
];

export class CoachEngine {
  private state: CoachState = INITIAL;
  private listeners = new Set<() => void>();

  private stream: MediaStream | null = null;
  readonly video: HTMLVideoElement;
  private overlay: HTMLCanvasElement | null = null;
  private tracker = new PoseTracker();
  private detector = new CompressionDetector();
  private metronome = new Metronome();
  private recorder: SessionRecorder | null = null;
  private wakeLock: { release(): Promise<void> } | null = null;

  private raf = 0;
  private tick = 0;
  private lastVideoTime = -1;
  private lastHandsSeen = 0;
  private lastCompression = 0;
  /** آخر تنبيه تبديل عُرض للمستخدم (تديره شاشة المدرّب). */
  swapsShown = 0;

  constructor(private voice: Voice) {
    this.video = document.createElement('video');
    this.video.playsInline = true;
    this.video.muted = true;
    this.video.autoplay = true;
    this.video.className = 'cam-video';
  }

  // ── متجر الحالة ──────────────────────────────────────────────
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getSnapshot = () => this.state;

  private set(patch: Partial<CoachState>): void {
    let changed = false;
    for (const k in patch) {
      const key = k as keyof CoachState;
      if (this.state[key] !== patch[key]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  /** توجيه صوتي مباشر من الشاشات (مثل «انظر إلى صدره»). */
  say(key: VoiceKey): void {
    this.voice.say(key);
  }

  // ── الكاميرا والموديل ──────────────────────────────────────────
  async startCamera(): Promise<void> {
    if (this.state.camera === 'loading' || this.state.camera === 'ready') return;
    this.set({ camera: 'loading', input: 'camera' });
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await Promise.all([this.video.play(), this.tracker.init()]);
      this.set({ camera: 'ready' });
      this.loop();
    } catch (err) {
      console.warn('[nabda] camera/AI unavailable:', err);
      this.stopCamera();
      this.set({ camera: 'denied', input: 'manual' });
    }
  }

  /** وضع اللمس: المنقذ أو المتدرّب يضغط الشاشة مع كل ضغطة. */
  useManualInput(): void {
    this.stopCamera();
    this.set({ input: 'manual', camera: this.state.camera === 'denied' ? 'denied' : 'idle' });
  }

  /** يضع عنصر الفيديو داخل الواجهة ويرسم الهيكل على canvas فوقه. */
  attachView(container: HTMLElement | null, overlay: HTMLCanvasElement | null): void {
    if (container && this.video.parentElement !== container) container.prepend(this.video);
    this.overlay = overlay;
  }

  stopCamera(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    if (this.state.camera === 'ready' || this.state.camera === 'loading') this.set({ camera: 'idle' });
  }

  // ── الجلسة ─────────────────────────────────────────────────
  startSession(mode: Mode): void {
    this.detector.reset();
    this.recorder = new SessionRecorder(mode);
    this.lastCompression = 0;
    this.swapsShown = 0;
    this.lastHandsSeen = performance.now();
    this.set({ running: true, mode, rate: 0, count: 0, correctPct: 0, cue: 'start', elapsedMs: 0, pulse: 0, swaps: 0 });
    this.metronome.start();
    this.voice.say('start');
    void this.requestWakeLock();
    window.clearInterval(this.tick);
    this.tick = window.setInterval(() => this.onSecond(), 1000);
    if (this.state.input === 'camera' && !this.raf) this.loop();
  }

  /** ضغطة يدوية (وضع اللمس). */
  manualPress(): void {
    if (!this.state.running || this.state.input !== 'manual') return;
    this.onCompression(this.detector.registerManual(performance.now()));
  }

  stopSession(): SessionSummary | null {
    window.clearInterval(this.tick);
    this.metronome.stop();
    this.voice.cancel();
    void this.wakeLock?.release().catch(() => undefined);
    this.wakeLock = null;
    const summary = this.recorder ? (this.recorder.end(), this.recorder.summary()) : null;
    this.recorder = null;
    this.stopCamera();
    this.set({ running: false });
    return summary;
  }

  // ── الحلقة الداخلية ──────────────────────────────────────────
  private loop = (): void => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.tracker.ready || this.video.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.video.currentTime;

    const now = performance.now();
    const frame = this.tracker.track(this.video, now);
    if (frame.handsVisible) this.lastHandsSeen = now;
    this.draw(frame);

    if (this.state.running && this.state.input === 'camera') {
      const c = this.detector.push(now, frame.signal);
      if (c) this.onCompression(c);
    }
    this.set({ handsVisible: frame.handsVisible, shouldersVisible: frame.shouldersVisible });
    if (this.state.running) this.updateCue(now);
  };

  private onCompression(c: Compression): void {
    if (!this.recorder) return;
    this.recorder.add(c);
    this.lastCompression = c.t;
    this.set({
      count: this.recorder.count,
      correctPct: this.recorder.correctPct,
      rate: c.rate || this.state.rate,
      pulse: this.state.pulse + 1,
    });
    this.updateCue(c.t);
  }

  private updateCue(now: number): void {
    const rate = this.detector.rateAt(now);
    let cue: Cue;
    if (this.state.input === 'camera' && now - this.lastHandsSeen > HANDS_LOST_MS) cue = 'handsLost';
    else if (this.lastCompression && now - this.lastCompression > PAUSE_MS) cue = 'dontStop';
    else if (!rate) cue = 'start';
    else if (rate < RATE_MIN) cue = 'faster';
    else if (rate > RATE_MAX) cue = 'slower';
    else cue = 'good';

    this.set({ cue, rate: cue === 'dontStop' ? 0 : rate || this.state.rate });

    if (cue === 'faster' || cue === 'slower' || cue === 'dontStop') this.voice.say(cue, { repeat: true });
    else if (cue === 'good') this.voice.say('good');
  }

  private onSecond(): void {
    if (!this.recorder) return;
    const now = performance.now();
    if (this.state.input === 'manual') this.updateCue(now); // في وضع الكاميرا تُحدَّث كل إطار
    this.recorder.sample(this.state.cue === 'dontStop' ? 0 : this.detector.rateAt(now));
    const elapsedMs = Date.now() - this.recorder.startedAt;
    const swaps = Math.floor(elapsedMs / SWAP_EVERY_MS);
    if (swaps > this.state.swaps) this.voice.say('swap');
    this.set({ elapsedMs, swaps });
  }

  private draw(frame: PoseFrame): void {
    const cv = this.overlay;
    if (!cv) return;
    const w = this.video.videoWidth;
    const h = this.video.videoHeight;
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    const lm = frame.landmarks;
    if (!lm) return;
    const pt = (i: number) => (lm[i] && lm[i].visibility > 0.5 ? { x: lm[i].x * w, y: lm[i].y * h } : null);

    g.lineWidth = Math.max(3, w / 160);
    g.strokeStyle = '#22E3A0';
    g.lineCap = 'round';
    for (const [a, b] of SKELETON) {
      const p = pt(a);
      const q = pt(b);
      if (!p || !q) continue;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(q.x, q.y);
      g.stroke();
    }
    for (const i of [LM.leftShoulder, LM.rightShoulder, LM.leftElbow, LM.rightElbow]) {
      const p = pt(i);
      if (!p) continue;
      g.beginPath();
      g.fillStyle = '#0B0D12';
      g.arc(p.x, p.y, g.lineWidth * 1.6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    for (const i of [LM.leftWrist, LM.rightWrist]) {
      const p = pt(i);
      if (!p) continue;
      g.beginPath();
      g.fillStyle = '#FF4A3A';
      g.arc(p.x, p.y, g.lineWidth * 2.6, 0, Math.PI * 2);
      g.fill();
    }
  }

  private async requestWakeLock(): Promise<void> {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } };
      this.wakeLock = (await nav.wakeLock?.request('screen')) ?? null;
    } catch {
      /* غير مدعوم — الشاشة قد تنطفئ حسب إعدادات الجهاز */
    }
  }
}
