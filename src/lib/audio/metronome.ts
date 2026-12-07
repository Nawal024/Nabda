/**
 * مترونوم دقيق بنمط «الجدولة المسبقة» (lookahead scheduling):
 * المؤقت العادي يتذبذب، لذلك نجدول النقرات على ساعة AudioContext نفسها قبلها بـ 100ms.
 */
import { getAudioContext, playClick } from './audioContext';

export const TARGET_BPM = 110; // منتصف النطاق المعتمد 100–120

export class Metronome {
  private timer: number | null = null;
  private nextAt = 0;
  private readonly interval: number;
  private onBeat?: () => void;

  constructor(bpm = TARGET_BPM) {
    this.interval = 60 / bpm;
  }

  /** onBeat يُستدعى مع كل نقرة (لتحريك الواجهة مع الإيقاع). */
  start(onBeat?: () => void): void {
    const ctx = getAudioContext();
    if (!ctx || this.timer !== null) return;
    this.onBeat = onBeat;
    this.nextAt = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(ctx), 25);
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  get running(): boolean {
    return this.timer !== null;
  }

  private schedule(ctx: AudioContext): void {
    while (this.nextAt < ctx.currentTime + 0.1) {
      playClick(false, this.nextAt);
      const delay = Math.max(0, (this.nextAt - ctx.currentTime) * 1000);
      if (this.onBeat) window.setTimeout(this.onBeat, delay);
      this.nextAt += this.interval;
    }
  }
}
