import Pill, { PillDot } from './Pill'
import { PROVENANCE_LABEL, type ProvenanceKind } from './types'

const colorToken = (kind: ProvenanceKind, property: 'fill' | 'border' | 'fg' | 'dot') =>
  `var(--color-provenance-${kind}-${property})`

interface ProvenanceBadgeProps {
  kind: ProvenanceKind
  className?: string
  /**
   * Dot only, no label text — for dense grids (e.g. several KPI mini-cards
   * in one row) where the full pill would overflow. DESIGN.md requires
   * every value to carry a provenance marker for audit integrity; this
   * keeps that marker without repeating the same label three times in a
   * few square inches. The label is still available via `title`/aria.
   */
  compact?: boolean
}

export default function ProvenanceBadge({ kind, className, compact }: ProvenanceBadgeProps) {
  if (compact) {
    return (
      <span
        role="img"
        aria-label={`${PROVENANCE_LABEL[kind]} value`}
        title={PROVENANCE_LABEL[kind]}
        className={['inline-block h-2 w-2 shrink-0 rounded-full', className].filter(Boolean).join(' ')}
        style={{ backgroundColor: colorToken(kind, 'dot') }}
      />
    )
  }
  return (
    <Pill
      className={['px-2 text-label-code uppercase', className].filter(Boolean).join(' ')}
      style={{
        backgroundColor: colorToken(kind, 'fill'),
        borderColor: colorToken(kind, 'border'),
        color: colorToken(kind, 'fg'),
      }}
    >
      <PillDot style={{ backgroundColor: colorToken(kind, 'dot') }} />
      {PROVENANCE_LABEL[kind]}
    </Pill>
  )
}
