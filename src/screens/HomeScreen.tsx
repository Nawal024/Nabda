import { useApp } from '../app/AppContext';
import { LogoMark } from '../components/Logo';
import { useI18n } from '../i18n';
import { unlockAudio, playClick } from '../lib/audio/audioContext';
import './HomeScreen.css';

/** شاشة 2 · الرئيسية: زر واحد كبير للطوارئ، ومدخل وضع التدريب. */
export function HomeScreen() {
  const { t, toggleLang } = useI18n();
  const { go, setMode, resetEmergency } = useApp();

  const startEmergency = () => {
    unlockAudio(); // لمسة المستخدم تفتح الصوت في iOS
    playClick(true);
    resetEmergency();
    setMode('emergency');
    go('call');
  };

  const startTraining = () => {
    unlockAudio();
    resetEmergency();
    setMode('training');
    go('place');
  };

  return (
    <section className="sc home">
      <div className="hm-top">
        <span className="wm">
          <LogoMark />
          {t.appName}
        </span>
        <button className="pill" onClick={toggleLang} aria-label="Language">
          {t.langSwitch}
        </button>
      </div>

      <p className="sub hm-for">{t.homeFor}</p>
      <div className="sos">
        <i />
        <i />
        <button onClick={startEmergency}>
          {t.startCpr}
          <small>{t.startCprSub}</small>
        </button>
      </div>

      <button className="trl" onClick={startTraining}>
        <span>
          <b>{t.trainingMode}</b>
          <small>{t.trainingModeSub}</small>
        </span>
        <span className="trl-arrow">‹</span>
      </button>
      <div className="disc">
        {t.disclaimer}
        {' · '}
        <button className="disc-link" onClick={() => go('contacts')}>
          {t.editContacts}
        </button>
      </div>
    </section>
  );
}
