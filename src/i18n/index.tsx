import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ar, type Dict } from './ar';
import { en } from './en';
import { storage } from '../lib/platform/storage';

export type Lang = 'ar' | 'en';

const dictionaries: Record<Lang, Dict> = { ar, en };

/** اللغة الافتراضية: المحفوظة، وإلا لغة الجهاز (عربي إذا كانت تبدأ بـ ar، وإلا إنجليزي). */
function initialLang(): Lang {
  const saved = storage.get<Lang | null>('lang', null);
  if (saved === 'ar' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
}

interface I18nValue {
  lang: Lang;
  t: Dict;
  toggleLang: () => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    storage.set('lang', lang);
  }, [lang]);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      t: dictionaries[lang],
      toggleLang: () => setLang((l) => (l === 'ar' ? 'en' : 'ar')),
    }),
    [lang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export type { Dict };
