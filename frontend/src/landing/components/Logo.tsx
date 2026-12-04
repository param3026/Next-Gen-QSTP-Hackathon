import { brand } from '../content/copy'

// HISN hex mark — matches frontend/src/components/layout/BrandMark.tsx.
// landing/ imports nothing from frontend/, so the SVG is duplicated here.
export default function Logo({ size = 28, wordmark = true }: { size?: number; wordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <filter id="lg">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <linearGradient id="lhb" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0E3040" />
            <stop offset="60%" stopColor="#2FE4CA" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        {/* Shadow */}
        <polygon points="32,5 54,17 54,47 32,59 10,47 10,17" fill="#060E13" transform="translate(2,2)" opacity="0.65" />
        {/* Face */}
        <polygon points="32,5 54,17 54,47 32,59 10,47 10,17" fill="#0D1A20" stroke="url(#lhb)" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Right-edge highlight */}
        <line x1="54" y1="17" x2="54" y2="47" stroke="#2FE4CA" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        {/* Thermometer stem */}
        <rect x="29.5" y="16" width="5" height="22" rx="2.5" fill="#0D1A20" stroke="#2FE4CA" strokeWidth="1.4" filter="url(#lg)" />
        {/* Ticks */}
        <line x1="34.5" y1="20" x2="37" y2="20" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.7" />
        <line x1="34.5" y1="23" x2="36" y2="23" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.7" />
        <line x1="34.5" y1="26" x2="37" y2="26" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.7" />
        <line x1="34.5" y1="29" x2="36" y2="29" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.7" />
        <line x1="34.5" y1="32" x2="37" y2="32" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.7" />
        {/* Mercury */}
        <rect x="30.5" y="28" width="3" height="9" rx="1.5" fill="#2FE4CA" opacity="0.9" />
        {/* Bulb */}
        <circle cx="32" cy="40" r="5" fill="#0D1A20" stroke="#2FE4CA" strokeWidth="1.6" filter="url(#lg)" />
        <circle cx="32" cy="40" r="3" fill="#2FE4CA" opacity="0.95" />
        {/* Left cold-chain arrow */}
        <path d="M24,36 Q22,36 20,34 Q18,32 16,32 Q14,32 13,33" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" fill="none" filter="url(#lg)" />
        <polyline points="15,30.5 13,33 15,35.5" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {/* Right cold-chain arrow */}
        <path d="M40,26 Q42,26 44,28 Q46,30 48,30 Q50,30 51,29" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" fill="none" filter="url(#lg)" />
        <polyline points="49,26.5 51,29 49,31.5" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
      {wordmark && (
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1em', letterSpacing: '0.08em', color: 'var(--color-text-primary)' }}>
          {brand.name}
          <span style={{ marginLeft: '0.35em', fontWeight: 400, opacity: 0.7, fontSize: '0.9em' }}>{brand.nameAr}</span>
        </span>
      )}
    </span>
  )
}
