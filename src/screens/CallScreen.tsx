import { useState } from 'react';
import { useApp, useNow } from '../app/AppContext';
import { PhoneIcon } from '../components/Illustrations';
import { useI18n } from '../i18n';
import { mmss } from '../lib/session/format';
import {
  getPosition,
  mapsLink,
  openExternal,
  shareOrCopy,
  smsLink,
  telLink,
} from '../lib/platform/emergency';
import './CallScreen.css';

type LocState = 'idle' | 'locating' | 'ready' | 'failed';

/**
 * شاشة 3 · الاتصال. لا يحدث أي اتصال أو إرسال تلقائيًا:
 * المستخدم يضغط زر الاتصال بنفسه، ويضغط إرسال الموقع بنفسه.
 */
export function CallScreen() {
  const { t } = useI18n();
  const { go, callStartedAt, markCalled, contacts, toast } = useApp();
  const now = useNow();
  const [loc, setLoc] = useState<LocState>('idle');

  const call = () => {
    markCalled();
    openExternal(telLink());
  };

  const sendLocation = async () => {
    setLoc('locating');
    try {
      const pos = await getPosition();
      const body = `${t.locationMessage} ${mapsLink(pos.coords.latitude, pos.coords.longitude)}`;
      setLoc('ready');
      if (contacts.length) openExternal(smsLink(contacts.map((c) => c.phone), body));
      else await shareOrCopy({ title: t.appName, text: body });
    } catch {
      setLoc('failed');
      toast(t.locationFailed);
    }
  };

  return (
    <section className="sc call-sc">
      <div className="callc">
        <button className={`ph ${callStartedAt ? 'live' : ''}`} onClick={call} aria-label={t.call997}>
          <PhoneIcon />
        </button>
        <div className="sub">{callStartedAt ? t.callOpened : t.tapToCall}</div>
        <div className="n">{t.ambulance}</div>
        {callStartedAt && <div className="t ltr">{mmss(now - callStartedAt)}</div>}
      </div>

      {!callStartedAt && (
        <button className="big green call-btn" onClick={call}>
          <PhoneIcon size={20} /> {t.call997}
        </button>
      )}

      <div className="row2 warn">
        <span className="ic">🔊︎</span>
        <div>
          <b>{t.speaker}</b>
          <small>{t.speakerSub}</small>
        </div>
      </div>

      <button className={`row2 loc ${loc}`} onClick={sendLocation} disabled={loc === 'locating'}>
        <span className="ic">{loc === 'ready' ? '✓' : '⌖'}</span>
        <div>
          <b>
            {loc === 'ready' ? t.locationReady : loc === 'locating' ? t.locating : t.sendLocation}
          </b>
          <small>
            {loc === 'ready'
              ? t.locationReadySub
              : contacts.length
                ? contacts.map((c) => c.name).join('، ')
                : t.sendLocationSub}
          </small>
        </div>
      </button>

      <div className="sp" />
      <p className="sub call-hint">{t.callFirstHint}</p>
      <button className="big ghost" onClick={() => go('breathing')}>
        {t.nextBreathing}
      </button>
    </section>
  );
}
