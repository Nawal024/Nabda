import { useEffect, useState } from 'react';
import { useApp, useCoach } from '../app/AppContext';
import { CallPill } from '../components/CallPill';
import { useI18n } from '../i18n';
import { mmss } from '../lib/session/format';
import './SwapScreen.css';

const BACK_IN = 5;

/**
 * شاشة 7 · تنبيه التبديل كل دقيقتين.
 * الجلسة لا تتوقف هنا: الإيقاع والعدّ مستمران حتى يكمل الشخص الآخر مباشرة.
 */
export function SwapScreen() {
  const { t } = useI18n();
  const { go, mode } = useApp();
  const coach = useCoach();
  const [left, setLeft] = useState(BACK_IN);

  useEffect(() => {
    const id = window.setInterval(() => setLeft((n) => n - 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (left <= 0) go('coach');
  }, [left, go]);

  return (
    <section className="sc swap">
      <div className="top">
        {mode === 'emergency' ? <CallPill /> : <span className="pill trn">{t.trainingPill}</span>}
        <span className="pill rx">{mmss(coach.elapsedMs)}</span>
      </div>
      <div className="sw-ring">⇄</div>
      <h2 className="h">{t.swapNow}</h2>
      <p className="sub swap-sub">{t.swapSub}</p>
      <p className="rx swap-back">
        {t.swapBack} <b>{Math.max(0, left)}</b> {t.seconds}
      </p>
      <div className="sp" />
      <button className="big ghost" onClick={() => go('coach')}>
        {t.noOneContinue}
      </button>
    </section>
  );
}
