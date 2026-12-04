import type { ReactNode } from 'react'

// Clean minimal header — no decorative strips, no colored borders.
// 48px height, white surface, 1px bottom border. That's it.
export function PageHeader({
  title,
  leading,
  meta,
  children,
}: {
  title: ReactNode
  leading?: ReactNode
  meta?: ReactNode
  children?: ReactNode
}) {
  return (
    <header style={{
      height: 48,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      gap: 16,
      background: 'var(--color-surface)',
      borderBottom: '1px solid var(--color-border)',
      flexShrink: 0,
    }}>
      {/* Left side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {leading}
        {leading && (
          <span style={{ width: 1, height: 14, background: 'var(--color-border)', flexShrink: 0 }} />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--color-primary)',
            letterSpacing: '0.1em',
          }}>
            HISN
          </span>
          <span style={{ color: 'var(--color-border)', userSelect: 'none' }}>/</span>
          <h1 style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--color-text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {title}
          </h1>
        </div>
        {meta && (
          <>
            <span style={{ width: 1, height: 14, background: 'var(--color-border)', flexShrink: 0 }} />
            {meta}
          </>
        )}
      </div>

      {/* Right side */}
      {children && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {children}
        </div>
      )}
    </header>
  )
}
