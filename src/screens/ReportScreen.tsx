import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../app/AppContext';
import { RateChart } from '../components/RateChart';
import { useI18n } from '../i18n';
import { clock, mmss } from '../lib/session/format';
import { reportUrl } from '../lib/session/reportCodec';
import { shareOrCopy } from '../lib/platform/emergency';
import './ReportScreen.css';

/** شاشة 8 · تقرير التسليم للمسعف، مع رمز QR يحمل التقرير كاملًا داخل الرابط. */
export function ReportScreen() {
  const { t } = useI18n();
  const { summary, receivedReport, go, resetEmergency, toast } = useApp();
  const [qrSvg, setQrSvg] = useState('');

  const url = summary ? reportUrl(summary) : '';

  useEffect(() => {
    if (!url) return;
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'L', color: { dark: '#0B0D12', light: '#FFFFFF' } })
      .then(setQrSvg)
      .catch(() => setQrSvg(''));
  }, [url]);

  if (!summary) return null;
  const s = summary;

  const rows: [string, string | number][] = [
    [t.startTime, clock(s.startedAt)],
    [t.duration, mmss(s.durationMs)],
    [t.compressionCount, s.count],
    [t.correctRhythm, `${s.correctPct}%`],
    [t.avgRate, `${s.avgRate} ${t.perMin}`],
    [t.pauses, `${s.pauses} · ${Math.round(s.pauseMs / 1000)}${t.secShort}`],
  ];

  const share = async () => {
    const text = `${t.reportTitle} · ${t.startTime} ${clock(s.startedAt)} · ${t.duration} ${mmss(s.durationMs)} · ${s.count} ${t.compressions} · ${s.correctPct}% ${t.inRhythm} · ${s.avgRate}${t.perMin}`;
    const result = await shareOrCopy({ title: t.reportTitle, text, url });
    if (result === 'copied') toast(t.copied);
    if (result === 'failed') toast(t.copyFailed);
  };

  const home = () => {
    resetEmergency();
    go('home');
  };

  return (
    <section className="sc rp">
      <span className="pill call rp-pill">{receivedReport ? t.receivedReport : t.sessionEnded}</span>
      <h2 className="h rp-title">{t.handoverReport}</h2>

      <div className="grid">
        {rows.map(([label, value]) => (
          <div key={label}>
            <small>{label}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>

      <div className="chart">
        <div className="chart-head">
          <span>{t.rateOverSession}</span>
          <span>{t.range}</span>
        </div>
        <RateChart history={s.history} />
      </div>

      {!receivedReport && (
        <div className="qr">
          <div className="qr-code" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <div>
            <b>{t.scanToTransfer}</b>
            <div className="sub">{t.scanSub}</div>
          </div>
        </div>
      )}

      <div className="sp" />
      <div className="duo">
        {!receivedReport && (
          <button className="big red" onClick={share}>
            {t.share}
          </button>
        )}
        <button className="big ghost" onClick={home}>
          {t.home}
        </button>
      </div>
    </section>
  );
}
