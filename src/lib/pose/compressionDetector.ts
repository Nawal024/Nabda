/**
 * كاشف الضغطات — قلب «نبضة».
 *
 * يستقبل إشارة واحدة: الموضع العمودي لليدين (y مُطبَّع من 0 إلى 1، ويزيد كلما نزلت اليد)
 * كما يخرجها موديل الوضعية لكل إطار، ويحوّلها إلى أحداث «ضغطة» وإيقاع بالدقيقة.
 *
 * الخوارزمية (بدون تعلم إضافي، وتعمل لحظيًا):
 *  1) تنعيم أُسّي خفيف لإزالة رجفة الموديل.
 *  2) غلاف متكيّف: أعلى وأدنى قيمة خلال آخر ثانيتين ← يعطي مدى الحركة الحالي.
 *  3) عتبتان مع تخلّف (hysteresis) عند 35% و 65% من المدى:
 *     نزول فوق 65% = بداية الضغط، ثم صعود تحت 35% = اكتملت ضغطة واحدة.
 *  4) فترة حظر 250ms (حد أعلى 240 ضغطة/د) لمنع العدّ المزدوج.
 *  5) الإيقاع = متوسط الفواصل لآخر 5 ضغطات، ويُصفَّر بعد توقف طويل.
 *
 * الكلاس نقي (بدون DOM) حتى يُختبر بإشارات اصطناعية في tests/.
 */

export interface DetectorOptions {
  /** أصغر مدى حركة يُعتبر ضغطًا (بوحدة ارتفاع الإطار). يمنع عدّ الرجفة كضغطات. */
  minAmplitude: number;
  /** نافذة الغلاف المتكيّف بالمللي ثانية. */
  windowMs: number;
  /** أقل زمن بين ضغطتين. */
  refractoryMs: number;
  /** معامل التنعيم الأُسّي (0..1)، الأعلى = تنعيم أقل. */
  smoothing: number;
  /** عدد الفواصل المستخدمة لحساب الإيقاع. */
  rateWindow: number;
  /** أي فجوة أطول من هذا تُعتبر توقفًا وتبدأ حساب الإيقاع من جديد. */
  pauseMs: number;
}

export const DEFAULT_DETECTOR_OPTIONS: DetectorOptions = {
  minAmplitude: 0.012,
  windowMs: 2000,
  refractoryMs: 250,
  smoothing: 0.55,
  rateWindow: 5,
  pauseMs: 2000,
};

export interface Compression {
  /** وقت الضغطة (أعمق نقطة) بالمللي ثانية. */
  t: number;
  /** الإيقاع لحظة الضغطة، أو 0 إذا لم تتوفر ضغطات كافية بعد. */
  rate: number;
}

type Phase = 'up' | 'down';

export class CompressionDetector {
  private readonly opts: DetectorOptions;
  private samples: { t: number; y: number }[] = [];
  private smoothed: number | null = null;
  private phase: Phase = 'up';
  private bottomT = 0;
  private bottomY = -Infinity;
  private lastCompressionT = -Infinity;
  private times: number[] = [];

  constructor(options: Partial<DetectorOptions> = {}) {
    this.opts = { ...DEFAULT_DETECTOR_OPTIONS, ...options };
  }

  /**
   * أدخل عيّنة جديدة. `y = null` تعني أن اليدين غير ظاهرتين في هذا الإطار.
   * ترجع الضغطة إذا اكتملت واحدة في هذا الإطار.
   */
  push(t: number, y: number | null): Compression | null {
    if (y === null || !Number.isFinite(y)) return null;

    const { smoothing, windowMs } = this.opts;
    this.smoothed = this.smoothed === null ? y : this.smoothed + smoothing * (y - this.smoothed);
    const s = this.smoothed;

    this.samples.push({ t, y: s });
    while (this.samples.length && t - this.samples[0].t > windowMs) this.samples.shift();

    let min = Infinity;
    let max = -Infinity;
    for (const p of this.samples) {
      if (p.y < min) min = p.y;
      if (p.y > max) max = p.y;
    }
    const range = max - min;
    if (range < this.opts.minAmplitude) {
      this.phase = 'up';
      return null;
    }

    const high = min + range * 0.65;
    const low = min + range * 0.35;

    if (this.phase === 'up') {
      if (s > high) {
        this.phase = 'down';
        this.bottomY = s;
        this.bottomT = t;
      }
      return null;
    }

    // phase === 'down': نتتبع أعمق نقطة حتى ترتفع اليد
    if (s > this.bottomY) {
      this.bottomY = s;
      this.bottomT = t;
    }
    if (s < low) {
      this.phase = 'up';
      if (this.bottomT - this.lastCompressionT < this.opts.refractoryMs) return null;
      return this.register(this.bottomT);
    }
    return null;
  }

  /** تسجيل ضغطة يدويًا (وضع اللمس حين لا تتوفر كاميرا). */
  registerManual(t: number): Compression {
    return this.register(t);
  }

  /** الإيقاع الحالي، أو 0 إذا توقف المنقذ أو لم يبدأ. */
  rateAt(now: number): number {
    const last = this.times[this.times.length - 1];
    if (last === undefined || now - last > this.opts.pauseMs) return 0;
    return this.computeRate();
  }

  reset(): void {
    this.samples = [];
    this.smoothed = null;
    this.phase = 'up';
    this.bottomY = -Infinity;
    this.lastCompressionT = -Infinity;
    this.times = [];
  }

  private register(t: number): Compression {
    const last = this.times[this.times.length - 1];
    if (last !== undefined && t - last > this.opts.pauseMs) this.times = [];
    this.times.push(t);
    if (this.times.length > this.opts.rateWindow + 1) this.times.shift();
    this.lastCompressionT = t;
    return { t, rate: this.computeRate() };
  }

  private computeRate(): number {
    const n = this.times.length;
    if (n < 3) return 0;
    const span = this.times[n - 1] - this.times[0];
    return Math.round((60000 * (n - 1)) / span);
  }
}
