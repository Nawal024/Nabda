import { useApp, useNow } from '../app/AppContext';
import { useI18n } from '../i18n';
import { mmss } from '../lib/session/format';
import { openExternal, telLink } from '../lib/platform/emergency';

/**
 * شارة الاتصال في أعلى شاشات الطوارئ.
 * إذا اتصل المستخدم: تعرض مدة الاتصال. وإلا: زر «اتصل 997» ظاهر دائمًا — لا اتصال تلقائي.
 */
export function CallPill() {
  const { mode, callStartedAt, markCalled } = useApp();
  const { t } = useI18n();
  const now = useNow();

  if (mode !== 'emergency') return <span className="pill trn">{t.trainingPill}</span>;

  if (callStartedAt) {
    return <span className="pill call rx">997 · {mmss(now - callStartedAt)}</span>;
  }

  return (
    <button
      className="pill call-now rx"
      onClick={() => {
        markCalled();
        openExternal(telLink());
      }}
    >
      {t.call997}
    </button>
  );
}
