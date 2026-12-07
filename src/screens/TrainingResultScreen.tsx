import { useEffect, useState } from 'react';
import { useApp } from '../app/AppContext';
import { useI18n } from '../i18n';
import { mmss } from '../lib/session/format';
import './TrainingResultScreen.css';

const CIRC = 465; // 2π × 74

/** شاشة 9 · نتيجة التدريب: النسبة، توزيع الإيقاع، ونصيحة واحدة. */
export function TrainingResultScreen() {
  const { t } = useI18n();
  const { summary: s, go, setMode } = useApp();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => setShown(s?.correctPct ?? 0), 50);
    return () => window.clearTimeout(id);
  }, [s]);

  if (!s) return null;

  const title = s.correctPct >= 80 ? t.excellent : s.correctPct >= 60 ? t.goodClose : t.keepPracticing;
  const tip =
    s.slowPct >= s.fastPct && s.slowPct > 10 ? t.tipSlow : s.fastPct > 10 ? t.tipFast : t.tipGood;

  return (
    <section className="sc res">
      <span className="pill trn res-pill">{t.trainingOnPillow}</span>
      <div className="gauge">
        <svg viewBox="0 0 170 170">
          <circle cx="85" cy="85" r="74" fill="none" stroke="#1C2029" strokeWidth="12" />
          <circle
            cx="85"
            cy="85"
            r="74"
            fill="none"
            stroke="#6C8CFF"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - shown / 100)}
            style={{ transition: 'stroke-dashoffset 1s' }}
          />
        </svg>
        <b>
          {s.correctPct}%<small>{t.inRhythm}</small>
        </b>
      </div>
      <h2 className="h res-title">{title}</h2>

      <div className="dist">
        <i style={{ flex: s.correctPct || 1, background: 'var(--beat)' }} />
        <i style={{ flex: s.slowPct, background: 'var(--warn)' }} />
        <i style={{ flex: s.fastPct, background: 'var(--pulse)' }} />
      </div>
      <div className="leg">
        <span>
          {t.correct} {s.correctPct}%
        </span>
        <span>
          {t.slow} {s.slowPct}%
        </span>
        <span>
          {t.fast} {s.fastPct}%
        </span>
      </div>

      <div className="tipc">
        <b>{t.oneTip}</b>
        <div className="tipc-body">{tip}</div>
      </div>

      <div className="stats res-stats">
        <div>
          <b className="ltr">{mmss(s.durationMs)}</b>
          <small>{t.duration}</small>
        </div>
        <div>
          <b>{s.count}</b>
          <small>{t.compressions}</small>
        </div>
        <div>
          <b>{s.avgRate}</b>
          <small>{t.avgShort}</small>
        </div>
      </div>

      <div className="sp" />
      <div className="duo">
        <button
          className="big blue"
          onClick={() => {
            setMode('training');
            go('place');
          }}
        >
          {t.trainAgain}
        </button>
        <button
          className="big ghost"
          onClick={() => {
            setMode('emergency');
            go('home');
          }}
        >
          {t.home}
        </button>
      </div>
    </section>
  );
}
