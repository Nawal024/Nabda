/**
 * أدوات الطوارئ. قاعدة مهمة: لا شيء هنا يتصل أو يرسل من تلقاء نفسه.
 * كل إجراء يفتح تطبيق الجوال الأصلي (الهاتف أو الرسائل) والمستخدم هو من يضغط «اتصال» أو «إرسال»،
 * لتجنّب البلاغات الخاطئة والإزعاج للجهات.
 */
export const EMERGENCY_NUMBER = '997';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

export const telLink = (number = EMERGENCY_NUMBER) => `tel:${number}`;

const isApple = () => /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;

/** رابط رسالة نصية لعدة مستلمين — صيغة iOS تختلف عن أندرويد. */
export function smsLink(phones: string[], body: string): string {
  const to = phones.map((p) => p.replace(/[^\d+]/g, ''));
  const encoded = encodeURIComponent(body);
  return isApple()
    ? `sms:/open?addresses=${to.join(',')}&body=${encoded}`
    : `sms:${to.join(';')}?body=${encoded}`;
}

export function mapsLink(lat: number, lng: number): string {
  return `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function getPosition(timeoutMs = 8000): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('unsupported'));
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: timeoutMs,
      maximumAge: 30_000,
    });
  });
}

/** يفتح رابطًا خارجيًا (tel: / sms:) — يُستدعى فقط من ضغطة المستخدم. */
export function openExternal(href: string): void {
  window.location.href = href;
}

/** منتقي جهات الاتصال الأصلي (متاح في Chrome أندرويد فقط). */
interface ContactsManager {
  select(props: string[], opts?: { multiple?: boolean }): Promise<{ name?: string[]; tel?: string[] }[]>;
}

export const contactPickerSupported = () => 'contacts' in navigator && 'ContactsManager' in window;

export async function pickContacts(): Promise<Omit<EmergencyContact, 'id'>[]> {
  const mgr = (navigator as unknown as { contacts: ContactsManager }).contacts;
  const picked = await mgr.select(['name', 'tel'], { multiple: true });
  return picked
    .filter((c) => c.tel?.[0])
    .map((c) => ({ name: c.name?.[0] ?? c.tel![0], phone: c.tel![0] }));
}

/** مشاركة نص/رابط عبر قائمة المشاركة الأصلية، وإلا النسخ للحافظة. */
export async function shareOrCopy(data: { title: string; text: string; url?: string }): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share(data);
      return 'shared';
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return 'shared';
  }
  try {
    await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join('\n'));
    return 'copied';
  } catch {
    return 'failed';
  }
}
