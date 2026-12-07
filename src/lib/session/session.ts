/**
 * مسجّل الجلسة: يحفظ كل ضغطة، والتوقفات، ومنحنى الإيقاع لكل ثانية،
 * ثم يلخّصها في تقرير التسليم أو نتيجة التدريب. نقي وقابل للاختبار.
 */
import type { Compression } from '../pose/compressionDetector';

export const RATE_MIN = 100;
export const RATE_MAX = 120;
export const PAUSE_MS = 2000;
export const SWAP_EVERY_MS = 120_000;

export type Mode = 'emergency' | 'training';

export interface SessionSummary {
  startedAt: number;
  durationMs: number;
  count: number;
  /** نسب مئوية من الضغطات المقاسة (التي لها إيقاع). */
  correctPct: number;
  slowPct: number;
  fastPct: number;
  avgRate: number;
  pauses: number;
  pauseMs: number;
  /** الإيقاع لكل ثانية (0 = توقف). */
  history: number[];
}

export class SessionRecorder {
  readonly startedAt: number;
  private compressions: Compression[] = [];
  private pauses = 0;
  private pauseMs = 0;
  private history: number[] = [];
  private endedAt: number | null = null;

  constructor(
    readonly mode: Mode,
    now = Date.now(),
  ) {
    this.startedAt = now;
  }

  add(c: Compression): void {
    const last = this.compressions[this.compressions.length - 1];
    if (last && c.t - last.t > PAUSE_MS) {
      this.pauses++;
      this.pauseMs += c.t - last.t;
    }
    this.compressions.push(c);
  }

  /** تُستدعى مرة كل ثانية لبناء منحنى الإيقاع. */
  sample(rate: number): void {
    this.history.push(rate);
  }

  get count(): number {
    return this.compressions.length;
  }

  /** نسبة الضغطات بالإيقاع الصحيح حتى الآن (للعرض اللحظي). */
  get correctPct(): number {
    return this.summary().correctPct;
  }

  end(now = Date.now()): void {
    this.endedAt ??= now;
  }

  summary(now = Date.now()): SessionSummary {
    const measured = this.compressions.filter((c) => c.rate > 0);
    const total = measured.length || 1;
    const pct = (n: number) => Math.round((n / total) * 100);
    const correct = measured.filter((c) => c.rate >= RATE_MIN && c.rate <= RATE_MAX).length;
    const slow = measured.filter((c) => c.rate < RATE_MIN).length;
    const fast = measured.filter((c) => c.rate > RATE_MAX).length;
    return {
      startedAt: this.startedAt,
      durationMs: (this.endedAt ?? now) - this.startedAt,
      count: this.compressions.length,
      correctPct: measured.length ? pct(correct) : 0,
      slowPct: measured.length ? pct(slow) : 0,
      fastPct: measured.length ? pct(fast) : 0,
      avgRate: measured.length
        ? Math.round(measured.reduce((s, c) => s + c.rate, 0) / measured.length)
        : 0,
      pauses: this.pauses,
      pauseMs: this.pauseMs,
      history: [...this.history],
    };
  }
}
