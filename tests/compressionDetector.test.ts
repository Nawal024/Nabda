import { describe, expect, it } from 'vitest';
import { CompressionDetector } from '../src/lib/pose/compressionDetector';

/** يولّد إشارة رسغ اصطناعية: حركة جيبية بإيقاع معيّن + ضوضاء موديل واقعية. */
function simulate(opts: {
  bpm: number;
  seconds: number;
  fps?: number;
  amplitude?: number;
  noise?: number;
  seed?: number;
}) {
  const { bpm, seconds, fps = 30, amplitude = 0.04, noise = 0.004 } = opts;
  let seed = opts.seed ?? 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280) - 0.5;
  const det = new CompressionDetector();
  const events: { t: number; rate: number }[] = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = (i * 1000) / fps;
    const y = 0.5 + amplitude * Math.sin((2 * Math.PI * bpm * t) / 60000) + noise * rand() * 2;
    const c = det.push(t, y);
    if (c) events.push(c);
  }
  return { det, events, expected: Math.floor((bpm * seconds) / 60) };
}

describe('CompressionDetector', () => {
  it.each([80, 100, 110, 120, 140])('يعدّ الضغطات بدقة ≥ 95%% عند %i ضغطة/د', (bpm) => {
    const { events, expected } = simulate({ bpm, seconds: 30 });
    const accuracy = 1 - Math.abs(events.length - expected) / expected;
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
  });

  it('يحسب الإيقاع ضمن ±3 ضغطات/د', () => {
    const { events } = simulate({ bpm: 110, seconds: 20 });
    const last = events[events.length - 1];
    expect(Math.abs(last.rate - 110)).toBeLessThanOrEqual(3);
  });

  it('لا يعدّ الرجفة أو السكون كضغطات', () => {
    const { events } = simulate({ bpm: 110, seconds: 10, amplitude: 0.002, noise: 0.002 });
    expect(events.length).toBe(0);
  });

  it('يتجاهل الإطارات التي لا تظهر فيها اليدان', () => {
    const det = new CompressionDetector();
    for (let t = 0; t < 3000; t += 33) expect(det.push(t, null)).toBeNull();
  });

  it('يصفّر الإيقاع بعد توقف أطول من ثانيتين', () => {
    const { det, events } = simulate({ bpm: 110, seconds: 10 });
    const last = events[events.length - 1].t;
    expect(det.rateAt(last + 500)).toBeGreaterThan(0);
    expect(det.rateAt(last + 2500)).toBe(0);
  });

  it('يعمل في وضع اللمس اليدوي', () => {
    const det = new CompressionDetector();
    let c = { t: 0, rate: 0 };
    for (let i = 0; i < 10; i++) c = det.registerManual(i * 545);
    expect(Math.abs(c.rate - 110)).toBeLessThanOrEqual(1);
  });
});
