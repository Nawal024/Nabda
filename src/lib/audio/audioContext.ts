/**
 * AudioContext مشترك واحد للتطبيق.
 * المتصفحات (خاصة iOS) لا تسمح بالصوت إلا بعد لمسة من المستخدم،
 * لذلك نستدعي unlockAudio() داخل معالج الضغط على الأزرار الرئيسية.
 */
let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ctx = Ctor ? new Ctor() : null;
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio(): void {
  const c = getAudioContext();
  if (c?.state === 'suspended') void c.resume();
  // iOS: نطق فارغ يفتح speechSynthesis للاستخدام اللاحق
  try {
    if ('speechSynthesis' in window && !speechSynthesis.speaking) {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  } catch {
    /* غير مدعوم */
  }
}

/** نقرة قصيرة واضحة — تُستخدم للمترونوم وللعد التنازلي. */
export function playClick(accent = false, when?: number): void {
  const c = getAudioContext();
  if (!c) return;
  try {
    const t = when ?? c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.frequency.value = accent ? 1320 : 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  } catch {
    /* تجاهل */
  }
}
