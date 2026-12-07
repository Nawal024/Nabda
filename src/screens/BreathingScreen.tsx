import { useEffect, useState } from 'react';
import { useApp } from '../app/AppContext';
import { CallPill } from '../components/CallPill';
import { useI18n } from '../i18n';
import './BreathingScreen.css';

const SECONDS = 10;
const RING = 182; // محيط الدائرة (2πr، r=29)

/** شاشة 4 · افحص التنفس: عدّ تنازلي 10 ثوانٍ مع توجيه صوتي. */
export function BreathingScreen() {
  const { t } = useI18n();
  const { go, engine, toast } = useApp();
  const [left, setLeft] = useState(SECONDS);

  useEffect(() => {
    engine.say('breathing');
    const id = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(id);
  }, [engine]);

  return (
    <section className="sc breathing">
      <div className="top">
        <CallPill />
        <span className="pill">{t.step1of2}</span>
      </div>

      <div className="card br">
        <div className="cd">
          <svg viewBox="0 0 66 66">
            <circle cx="33" cy="33" r="29" fill="none" stroke="#272C37" strokeWidth="4" />
            <circle
              cx="33"
              cy="33"
              r="29"
              fill="none"
              stroke="#FF4A3A"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - left / SECONDS)}
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <b>{left}</b>
        </div>
        <div className="chest" />
        <div className="head" />
      </div>

      <h2 className="h breathing-title">{t.checkBreathing}</h2>
      <p className="sub">{t.checkBreathingSub}</p>
      <div className="say">
        <span className="wave">
          <i />
          <i />
          <i />
          <i />
        </span>
        {t.checkBreathingSay}
      </div>

      <div className="sp" />
      <button className="big red" onClick={() => go('place')}>
        {t.notBreathing}
      </button>
      <button className="big ghost breathing-alt" onClick={() => toast(t.recoveryToast)}>
        {t.isBreathing}
      </button>
    </section>
  );
}
