import { useEffect, useState } from 'react';
import { useApp, useCoach } from '../app/AppContext';
import { CallPill } from '../components/CallPill';
import { CameraView } from '../components/CameraView';
import { useI18n } from '../i18n';
import { playClick } from '../lib/audio/audioContext';
import './PlacePhoneScreen.css';

const COUNTDOWN = 3;

/**
 * شاشة 5 · ضع الجوال: تفتح الكاميرا وتتأكد أن اليدين والكتفين داخل الإطار،
 * ثم تبدأ عدًّا تنازليًا وتنتقل للمدرّب الحي تلقائيًا.
 */
export function PlacePhoneScreen() {
  const { t } = useI18n();
  const { go, engine, mode } = useApp();
  const coach = useCoach();
  const [count, setCount] = useState(COUNTDOWN);

  const ready = coach.camera === 'ready' && coach.handsVisible && coach.shouldersVisible;

  useEffect(() => {
    engine.say('placePhone');
    void engine.startCamera();
  }, [engine]);

  useEffect(() => {
    if (!ready) {
      setCount(COUNTDOWN);
      return;
    }
    const id = window.setInterval(() => {
      playClick(true);
      setCount((c) => c - 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [ready]);

  useEffect(() => {
    if (count <= 0) go('coach');
  }, [count, go]);

  const continueWithoutCamera = () => {
    engine.useManualInput();
    go('coach');
  };

  return (
    <section className="sc place">
      <div className="top">
        {mode === 'emergency' ? <CallPill /> : <span className="pill">{t.noCall}</span>}
        <span className="pill">{mode === 'emergency' ? t.step2of2 : t.trainingPill}</span>
      </div>
      <h2 className="h">{t.placePhone}</h2>
      <p className="sub">{t.placePhoneSub}</p>

      <CameraView className={`cam ${ready ? 'ok' : ''}`}>
        <span className="tag">{t.cameraTag}</span>
        <i className="cor a" />
        <i className="cor b" />
        <i className="cor c" />
        <i className="cor d" />
        {coach.camera === 'loading' && <div className="cam-msg">{t.loadingAi}</div>}
        {coach.camera === 'denied' && <div className="cam-msg">{t.cameraDenied}</div>}
      </CameraView>

      <div className="checks">
        <div className={`chk ${coach.handsVisible ? 'ok' : ''}`}>
          <i>✓</i>
          {t.handsSeen}
        </div>
        <div className={`chk ${coach.shouldersVisible ? 'ok' : ''}`}>
          <i>✓</i>
          {t.bodySeen}
        </div>
      </div>

      <div className="sp" />
      {coach.camera === 'denied' || coach.camera === 'loading' ? (
        <button className="big ghost" onClick={continueWithoutCamera}>
          {t.continueNoCamera}
        </button>
      ) : (
        <div className={`go3 ${ready ? 'on' : ''}`}>
          <b className="n">{count > 0 ? count : '✓'}</b>
          <div>
            <b className="go3-title">{t.autoStart}</b>
            <small>{t.autoStartSub}</small>
          </div>
        </div>
      )}
    </section>
  );
}
