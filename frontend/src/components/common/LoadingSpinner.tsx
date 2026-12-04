// HISN branded loading indicator — hex outline + rotating arc.
// Use for full-page loading states and inline data-fetch spinners.

export function LoadingSpinner({
  size = 48,
  label,
  fullPage = false,
}: {
  size?: number
  label?: string
  fullPage?: boolean
}) {
  const spinner = (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
      >
        {/* Static hex — dimmed brand shape */}
        <polygon
          points="32,4 54,16 54,48 32,60 10,48 10,16"
          stroke="var(--color-primary)"
          strokeWidth="1"
          opacity="0.18"
        />

        {/* Thermometer stem — static */}
        <rect x="30" y="18" width="4" height="14" rx="2" fill="var(--color-primary)" opacity="0.25" />
        <circle cx="32" cy="35" r="4" fill="var(--color-primary)" opacity="0.25" />

        {/* Rotating neon arc */}
        <circle
          cx="32"
          cy="32"
          r="27"
          stroke="var(--color-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="38 132"
          style={{ animation: 'hisn-spin 1.1s cubic-bezier(0.4,0,0.2,1) infinite' }}
          opacity="0.9"
        />

        {/* Second arc — offset for depth */}
        <circle
          cx="32"
          cy="32"
          r="22"
          stroke="var(--color-primary)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="20 118"
          style={{ animation: 'hisn-spin 1.6s cubic-bezier(0.4,0,0.2,1) infinite reverse' }}
          opacity="0.3"
        />
      </svg>

      {label && (
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: 'var(--color-text-secondary)',
        }}>
          {label}
        </span>
      )}
    </div>
  )

  if (fullPage) {
    return (
      <div style={{
        display: 'flex',
        height: '100%',
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--color-base)',
      }}>
        {spinner}
      </div>
    )
  }

  return spinner
}
