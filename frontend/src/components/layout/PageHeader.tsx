import { BrandMark } from './BrandMark'
import type { ReactNode } from 'react'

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
    <header className="page-header">
      {/* Left side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {leading}
        {leading && (
          <span style={{ width: 1, height: 14, background: 'var(--color-border)', flexShrink: 0 }} />
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
<<<<<<< Updated upstream
          <BrandMark size={24} />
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
=======
          <span className="page-header-brand">
            HISN
          </span>
          <span className="page-header-separator" aria-hidden="true">/</span>
          <h1 style={{ margin: 0, color: 'var(--color-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
>>>>>>> Stashed changes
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
