/** شعار نبضة: خط نبض ينتهي بنقطة. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="nabda-grad" x1="0" x2="1">
          <stop offset="0" stopColor="#FF4A3A" />
          <stop offset="1" stopColor="#FF8A5B" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="11" fill="#14171F" />
      <path
        d="M6 25h9l4.5 11L27 9l4.5 16H42"
        fill="none"
        stroke="url(#nabda-grad)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="27" cy="9" r="3.2" fill="#F4F1EC" />
    </svg>
  );
}
