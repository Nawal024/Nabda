/** رسومات الهوية: المنقذ بجانب المصاب (تظهر حين لا تتوفر الكاميرا). */

export function RescuerScene({ pushed = false }: { pushed?: boolean }) {
  return (
    <svg viewBox="0 0 390 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <rect x="60" y="196" width="230" height="40" rx="14" fill="#1C2029" />
      <circle cx="314" cy="214" r="22" fill="#1C2029" />
      <path d="M110 60 C96 100 88 150 92 206 L196 206 L176 162 L150 110 Z" fill="#1a1e27" />
      <polyline points="118,230 180,226 160,166 146,96 160,58" fill="none" stroke="#22E3A0" strokeWidth="3.5" />
      <g fill="#0B0D12" stroke="#22E3A0" strokeWidth="3">
        <circle cx="160" cy="58" r="6" />
        <circle cx="146" cy="96" r="6" />
        <circle cx="160" cy="166" r="6" />
        <circle cx="180" cy="226" r="6" />
        <circle cx="118" cy="230" r="6" />
      </g>
      <g style={{ transform: pushed ? 'translateY(9px)' : 'none', transition: 'transform .09s' }}>
        <polyline points="146,96 184,140 200,178" fill="none" stroke="#22E3A0" strokeWidth="3.5" />
        <circle cx="184" cy="140" r="6" fill="#0B0D12" stroke="#22E3A0" strokeWidth="3" />
        <circle
          cx="200"
          cy="186"
          r="22"
          fill="none"
          stroke="#FF4A3A"
          strokeWidth="2.5"
          style={{ opacity: pushed ? 1 : 0.35, transition: 'opacity .2s' }}
        />
        <circle cx="200" cy="186" r="10" fill="#FF4A3A" />
      </g>
      <path d="M232 160v40m-7-33 7-7 7 7m-14 26 7 7 7-7" stroke="#FF4A3A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function PhoneIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
    </svg>
  );
}
