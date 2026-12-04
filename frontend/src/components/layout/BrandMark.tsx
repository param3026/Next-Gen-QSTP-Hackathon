// Save the HISN logo PNG to: frontend/src/assets/hisn-logo.png
// Vite will inline small assets and hash larger ones automatically.
// The SVG below is only shown when the PNG fails to load.

let logoSrc: string | undefined
try {
  // Dynamic import so a missing file is a soft error, not a build crash.
  // @vite-ignore — intentional: falls back to SVG when the PNG isn't present
  logoSrc = new URL('../../assets/hisn-logo.png', import.meta.url).href
} catch {
  logoSrc = undefined
}

export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  if (logoSrc) {
    return (
      <img
        src={logoSrc}
        alt="HISN"
        width={size}
        height={size}
        className={className}
        style={{ objectFit: 'contain', display: 'block' }}
        onError={e => {
          // PNG not found — swap to the inline SVG fallback
          const img = e.currentTarget as HTMLImageElement
          img.style.display = 'none'
          const svg = img.nextElementSibling as SVGElement | null
          if (svg) svg.style.display = 'block'
        }}
      />
    )
  }

  return <FallbackMark size={size} className={className} />
}

function FallbackMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-label="HISN"
      className={className}
    >
      <defs>
        <filter id="fg">
          <feGaussianBlur stdDeviation="2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <linearGradient id="hb" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0E3040" />
          <stop offset="60%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      {/* 3-D shadow */}
      <polygon points="32,5 54,17 54,47 32,59 10,47 10,17" fill="#031418" transform="translate(2,2)" opacity="0.6" />
      {/* Face */}
      <polygon points="32,5 54,17 54,47 32,59 10,47 10,17" fill="#0D1A20" stroke="url(#hb)" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Highlight edge */}
      <line x1="54" y1="17" x2="54" y2="47" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
      {/* Thermometer stem */}
      <rect x="29.5" y="16" width="5" height="22" rx="2.5" fill="#0D1A20" stroke="#2FE4CA" strokeWidth="1.4" filter="url(#fg)" />
      {/* Ticks */}
      <line x1="34.5" y1="20" x2="37" y2="20" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.75" />
      <line x1="34.5" y1="23" x2="36" y2="23" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.75" />
      <line x1="34.5" y1="26" x2="37" y2="26" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.75" />
      <line x1="34.5" y1="29" x2="36" y2="29" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.75" />
      <line x1="34.5" y1="32" x2="37" y2="32" stroke="#2FE4CA" strokeWidth="1.1" opacity="0.75" />
      {/* Mercury */}
      <rect x="30.5" y="28" width="3" height="9" rx="1.5" fill="#2FE4CA" opacity="0.9" />
      {/* Bulb */}
      <circle cx="32" cy="40" r="5" fill="#0D1A20" stroke="#2FE4CA" strokeWidth="1.6" filter="url(#fg)" />
      <circle cx="32" cy="40" r="3" fill="#2FE4CA" opacity="0.95" />
      {/* Left cold-chain arrow */}
      <path d="M24,36 Q22,36 20,34 Q18,32 16,32 Q14,32 13,33" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" fill="none" filter="url(#fg)" />
      <polyline points="15,30.5 13,33 15,35.5" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Right cold-chain arrow */}
      <path d="M40,26 Q42,26 44,28 Q46,30 48,30 Q50,30 51,29" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" fill="none" filter="url(#fg)" />
      <polyline points="49,26.5 51,29 49,31.5" stroke="#2FE4CA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}
