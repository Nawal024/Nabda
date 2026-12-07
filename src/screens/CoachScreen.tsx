import { useEffect, useRef, useState } from 'react';
import { useApp, useCoach } from '../app/AppContext';
import { CallPill } from '../components/CallPill';
import { CameraView } from '../components/CameraView';
import { RescuerScene } from '../components/Illustrations';
import { useI18n, type Dict } from '../i18n';
import { mmss } from '../lib/session/format';
import type { Cue } from '../lib/coach/coachEngine';
import './CoachScreen.css';

const HOLD_TO_END_MS = 900;

const cueText = (t: Dict, cue: Cue) =>
  ({
    start: t.pressWithClick,
    faster: t.faster,
    slower: t.slower,
    good: t.good,
    dontStop: t.dontStop,
    handsLost: t.handsLost,
  })[cue];

const cueClass = (cue: Cue) => (cue === 'good' ? 'ok' : cue === 'dontStop' || cue === 'handsLost' ? 'bad' : '');

/** موضع مؤشر الإيقاع على شريط 80–140. */
const markerPos = (rate: number) => Math.max(0, Math.min(100, (((rate || 110) - 80) / 60) * 100));

/** شاشة 6 · المدرّب الحي: الكاميرا تعدّ الضغطات، والصوت يصحّح الإيقاع. */
export function CoachScreen() {
  const { t } = useI18n();
  const { go, engine, mode, setSummary } = useApp();
  const coach = useCoach();
  const [pushed, setPushed] = useState(false);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef(0);

  // يبدأ الجلسة عند أول دخول (العودة من شاشة التبديل لا تعيد البدء)
  useEffect(() => {
    if (!engine.getSnapshot().running) engine.startSession(mode);
  }, [engine, mode]);

  // كل دقيقتين: تنبيه التبديل
  useEffect(() => {
    if (coach.swaps > engine.swapsShown) {
      engine.swapsShown = coach.swaps;
      go('swap');
    }
  }, [coach.swaps, engine, go]);

  // ومضة مع كل ضغطة
  useEffect(() => {
    if (!coach.pulse) return;
    setPushed(true);
    const id = window.setTimeout(() => setPushed(false), 110);
    return () => window.clearTimeout(id);
  }, [coach.pulse]);

  // وضع اللمس: زر المسافة على الكمبيوتر
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        engine.manualPress();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine]);

  const finish = () => {
    const summary = engine.stopSession();
    setSummary(summary);
    go(mode === 'emergency' ? 'report' : 'result');
  };

  const startHold = () => {
    setHolding(true);
    holdTimer.current = window.setTimeout(finish, HOLD_TO_END_MS);
  };
  const cancelHold = () => {
    setHolding(false);
    window.clearTimeout(holdTimer.current);
  };

  const cls = cueClass(coach.cue);
  const manual = coach.input === 'manual';

  return (
    <section className="sc coach">
      <div className="top">
        {mode === 'emergency' ? <CallPill /> : <span className="pill trn">{t.trainingOnPillow}</span>}
        <span className="pill rec rx">{mmss(coach.elapsedMs)}</span>
      </div>

      <div className="meter">
        <div className={`bpm ${cls}`}>{coach.rate || '--'}</div>
        <div className="unit">{t.perMinute}</div>
        <div className="rng">
          <i className="z" />
          <i className={`m ${cls}`} style={{ left: `${markerPos(coach.rate)}%` }} />
        </div>
        <div className="ticks">
          <span>80</span>
          <span>100</span>
          <span>120</span>
          <span>140</span>
        </div>
        <div className={`cue ${cls}`} aria-live="polite">
          🔊︎ <span>{cueText(t, coach.cue)}</span>
        </div>
      </div>

      {manual ? (
        <div
          className="pad"
          onPointerDown={(e) => {
            e.preventDefault();
            engine.manualPress();
          }}
        >
          <RescuerScene pushed={pushed} />
          <div className="tip">{t.tapHere}</div>
        </div>
      ) : (
        <CameraView className={`pad cam-pad ${pushed ? 'push' : ''}`} />
      )}

      <div className="stats">
        <div>
          <b>{coach.count}</b>
          <small>{t.compressions}</small>
        </div>
        <div>
          <b>{coach.correctPct}%</b>
          <small>{t.inRhythm}</small>
        </div>
        <button
          className={`end ${holding ? 'hold' : ''}`}
          onPointerDown={(e) => {
            e.preventDefault();
            startHold();
          }}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onContextMenu={(e) => e.preventDefault()}
        >
          <i />
          <span>
            <small>{t.holdToEnd}</small>
            <b>{t.end}</b>
          </span>
        </button>
      </div>
    </section>
  );
}
