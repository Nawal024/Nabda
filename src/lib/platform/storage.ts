/**
 * غلاف آمن حول localStorage: لا يرمي أخطاء في وضع التصفح الخاص أو عند امتلاء المساحة.
 * كل البيانات تبقى على الجهاز فقط.
 */
const PREFIX = 'nabda:';

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* التخزين غير متاح — نكمل بدون حفظ */
    }
  },
};
