export default function LogoMark({ size = 22, color = '#219ebc', opacity = 1 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ opacity }}>
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0" stopColor={color} stopOpacity="0.9" />
          <stop offset="1" stopColor="#8ecae6" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" stroke="url(#g)" strokeWidth="4" fill="none" />
      <rect x="28" y="12" width="8" height="40" rx="4" fill="url(#g)" />
      <rect x="12" y="28" width="40" height="8" rx="4" fill="url(#g)" />
    </svg>
  );
}
