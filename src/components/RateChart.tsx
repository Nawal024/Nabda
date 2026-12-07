import { RATE_MAX, RATE_MIN } from '../lib/session/session';

const W = 320;
const H = 70;
const LO = 70;
const HI = 150;

/** منحنى الإيقاع خلال الجلسة مع شريط النطاق الصحيح 100–120. */
export function RateChart({ history }: { history: number[] }) {
  const h = history.length ? history : [0];
  const y = (v: number) => H - Math.max(0, Math.min(1, (v - LO) / (HI - LO))) * H;
  const x = (i: number) => (h.length < 2 ? W : (i / (h.length - 1)) * W);
  const points = h.map((v, i) => `${x(i).toFixed(1)},${(v ? y(v) : H).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: 70, display: 'block' }}>
      <rect x="0" y={y(RATE_MAX)} width={W} height={y(RATE_MIN) - y(RATE_MAX)} fill="#22E3A0" opacity=".15" />
      <polyline fill="none" stroke="#F4F1EC" strokeWidth="2" vectorEffect="non-scaling-stroke" points={points} />
    </svg>
  );
}
