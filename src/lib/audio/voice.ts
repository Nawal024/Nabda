/**
 * التوجيه الصوتي.
 *
 * الأولوية لمقاطع مسجّلة مسبقًا في public/audio/<lang>/<key>.mp3 (صوت أوضح وثابت على كل الأجهزة).
 * إذا لم يوجد الملف، نرجع لقراءة النص آليًا عبر speechSynthesis المدمج في المتصفح.
 * لإضافة صوتك الخاص: ضعي الملفات بنفس الأسماء (انظري README).
 */
import type { Lang } from '../../i18n';
import type { VoiceKey } from '../../i18n/ar';

const MIN_GAP_MS = 2500; // لا نكرر نفس الجملة أسرع من هذا

export class Voice {
  private clips = new Map<string, HTMLAudioElement | null>();
  private lastKey: VoiceKey | null = null;
  private lastAt = 0;
  enabled = true;

  constructor(
    private lang: Lang,
    private texts: Record<VoiceKey, string>,
  ) {}

  setLanguage(lang: Lang, texts: Record<VoiceKey, string>): void {
    this.lang = lang;
    this.texts = texts;
  }

  /** ينطق الجملة إذا لم تُنطق للتو. repeat=true يسمح بتكرارها بعد الفاصل (مثل «لا تتوقف»). */
  say(key: VoiceKey, { repeat = false }: { repeat?: boolean } = {}): void {
    if (!this.enabled) return;
    const now = Date.now();
    if (key === this.lastKey && (!repeat || now - this.lastAt < MIN_GAP_MS)) return;
    if (now - this.lastAt < 900 && key !== 'swap') return; // لا نقاطع جملة قبل أن تنتهي
    this.lastKey = key;
    this.lastAt = now;
    void this.play(key);
  }

  cancel(): void {
    try {
      speechSynthesis.cancel();
    } catch {
      /* غير مدعوم */
    }
    this.lastKey = null;
  }

  private async play(key: VoiceKey): Promise<void> {
    const clip = await this.loadClip(key);
    if (clip) {
      clip.currentTime = 0;
      try {
        await clip.play();
        return;
      } catch {
        /* نرجع للنطق الآلي */
      }
    }
    this.speak(this.texts[key]);
  }

  private loadClip(key: VoiceKey): Promise<HTMLAudioElement | null> {
    const id = `${this.lang}/${key}`;
    if (this.clips.has(id)) return Promise.resolve(this.clips.get(id) ?? null);
    return new Promise((resolve) => {
      const audio = new Audio(`${import.meta.env.BASE_URL}audio/${id}.mp3`);
      audio.preload = 'auto';
      const done = (ok: boolean) => {
        this.clips.set(id, ok ? audio : null);
        resolve(ok ? audio : null);
      };
      audio.addEventListener('canplaythrough', () => done(true), { once: true });
      audio.addEventListener('error', () => done(false), { once: true });
      window.setTimeout(() => !this.clips.has(id) && done(false), 1500);
    });
  }

  private speak(text: string): void {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.lang === 'ar' ? 'ar-SA' : 'en-US';
      u.rate = 1.05;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch {
      /* غير مدعوم */
    }
  }
}
