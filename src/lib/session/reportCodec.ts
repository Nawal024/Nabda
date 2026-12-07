/**
 * ترميز تقرير التسليم داخل رابط (بدون خادم وبدون قاعدة بيانات).
 * المسعف يمسح رمز QR فيفتح الرابط، والتقرير كامل داخل الجزء بعد # فلا يصل لأي خادم.
 */
import type { SessionSummary } from './session';

const HASH_KEY = 'r';
const MAX_POINTS = 60;

/** نختصر المنحنى إلى 60 نقطة كحد أقصى حتى يبقى رمز QR صغيرًا وسهل المسح. */
function downsample(values: number[], max = MAX_POINTS): number[] {
  if (values.length <= max) return values;
  const step = values.length / max;
  return Array.from({ length: max }, (_, i) => {
    const slice = values.slice(Math.floor(i * step), Math.floor((i + 1) * step));
    return Math.round(slice.reduce((a, b) => a + b, 0) / (slice.length || 1));
  });
}

const toBase64Url = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
};

export function encodeReport(s: SessionSummary): string {
  const compact = [
    Math.round(s.startedAt / 1000),
    Math.round(s.durationMs / 1000),
    s.count,
    s.correctPct,
    s.slowPct,
    s.fastPct,
    s.avgRate,
    s.pauses,
    Math.round(s.pauseMs / 1000),
    downsample(s.history),
  ];
  return toBase64Url(JSON.stringify(compact));
}

export function decodeReport(code: string): SessionSummary | null {
  try {
    const a = JSON.parse(fromBase64Url(code)) as [
      number, number, number, number, number, number, number, number, number, number[],
    ];
    if (!Array.isArray(a) || a.length !== 10) return null;
    return {
      startedAt: a[0] * 1000,
      durationMs: a[1] * 1000,
      count: a[2],
      correctPct: a[3],
      slowPct: a[4],
      fastPct: a[5],
      avgRate: a[6],
      pauses: a[7],
      pauseMs: a[8] * 1000,
      history: a[9],
    };
  } catch {
    return null;
  }
}

export function reportUrl(s: SessionSummary): string {
  const base = `${location.origin}${import.meta.env.BASE_URL}`;
  return `${base}#${HASH_KEY}=${encodeReport(s)}`;
}

/** يقرأ تقريرًا من رابط الصفحة الحالي (عند فتحه من رمز QR). */
export function reportFromLocation(): SessionSummary | null {
  const match = location.hash.match(new RegExp(`^#${HASH_KEY}=([\\w-]+)$`));
  return match ? decodeReport(match[1]) : null;
}
