import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { useTrucks } from '../hooks/useTrucks'
import { TruckIcon, VesselIcon } from '../components/icons'
import type { RiskLevel } from '../types'

const RISK_ORDER: Record<RiskLevel, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }

const RISK_COLOR: Record<RiskLevel, string> = {
  CRITICAL: 'var(--color-risk-critical)',
  HIGH:     'var(--color-risk-high)',
  MEDIUM:   'var(--color-risk-medium)',
  LOW:      'var(--color-risk-low)',
}

const FILTERS: (RiskLevel | 'ALL')[] = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']

const COL_WIDTHS = '60px 1fr 72px 76px 80px 60px 64px 110px 80px'

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      fontFamily: 'var(--font-sans)',
      fontSize: 10,
      fontWeight: 500,
      color: 'var(--color-text-secondary)',
      letterSpacing: '0.03em',
    }}>
      {children}
    </span>
  )
}

export function Fleet() {
  const navigate = useNavigate()
  const { data: trucks = [] } = useTrucks()
  const [filter, setFilter] = useState<RiskLevel | 'ALL'>('ALL')

  const visible = trucks
    .filter(t => filter === 'ALL' || t.riskLevel === filter)
    .sort((a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>

      {/* Header */}
      <PageHeader
        title="Fleet & Vessels"
        meta={
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)' }}>
            {visible.length} of {trucks.length}
          </span>
        }
      >
        <div style={{ display: 'flex', gap: 4 }}>
          {FILTERS.map(lvl => {
            const isActive = filter === lvl
            const count = lvl === 'ALL' ? trucks.length : trucks.filter(t => t.riskLevel === lvl).length
            return (
              <button
                key={lvl}
                onClick={() => setFilter(lvl)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 4,
                  border: '1px solid',
                  borderColor: isActive ? 'var(--color-primary)' : 'var(--color-border)',
                  background: isActive ? 'var(--color-primary)' : 'transparent',
                  color: isActive ? '#fff' : 'var(--color-text-secondary)',
                  fontFamily: 'var(--font-display)',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.12s',
                }}
              >
                {lvl}
                {count > 0 && (
                  <span style={{ marginLeft: 4, opacity: 0.65, fontFamily: 'var(--font-mono)', fontSize: 10 }}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </PageHeader>

      {/* Table header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: COL_WIDTHS,
        padding: '8px 16px',
        gap: 8,
        background: 'var(--color-surface)',
        borderBottom: '1px solid var(--color-border)',
        flexShrink: 0,
      }}>
        <HeaderCell>Unit</HeaderCell>
        <HeaderCell>Route</HeaderCell>
        <HeaderCell>Temp</HeaderCell>
        <HeaderCell>Humidity</HeaderCell>
        <HeaderCell>Speed</HeaderCell>
        <HeaderCell>Door</HeaderCell>
        <HeaderCell>Refrig</HeaderCell>
        <HeaderCell>Risk</HeaderCell>
        <HeaderCell>Incident</HeaderCell>
      </div>

      {/* Table rows */}
      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--color-surface)' }}>
        {visible.map((truck, i) => {
          const rc = RISK_COLOR[truck.riskLevel]
          return (
            <div
              key={truck.id}
              onClick={() => navigate(`/trucks/${truck.id}`)}
              style={{
                display: 'grid',
                gridTemplateColumns: COL_WIDTHS,
                padding: '0 16px',
                gap: 8,
                height: 50,
                alignItems: 'center',
                cursor: 'pointer',
                borderBottom: '1px solid var(--color-border)',
                transition: 'background 0.1s',
                animation: `slide-in-up 0.2s ease-out ${Math.min(i * 30, 180)}ms both`,
              }}
              onMouseEnter={e => ((e.currentTarget as HTMLDivElement).style.background = 'var(--color-elevated)')}
              onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.background = 'transparent')}
            >
              {/* Unit ID + icon */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {truck.vehicleType === 'vessel'
                  ? <VesselIcon size={13} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
                  : <TruckIcon  size={13} style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }} />
                }
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)' }}>
                  {truck.id}
                </span>
              </div>

              {/* Route */}
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {truck.name}
              </span>

              {/* Temp — the number itself carries the status color */}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: rc }}>
                {truck.temperatureC != null ? `${truck.temperatureC.toFixed(1)}°` : '—'}
              </span>

              {/* Humidity */}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {truck.humidityPct}%
              </span>

              {/* Speed */}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {truck.speedKmh} km/h
              </span>

              {/* Door */}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: truck.doorOpen ? 'var(--color-risk-critical)' : 'var(--color-text-secondary)' }}>
                {truck.doorOpen ? 'Open' : 'Closed'}
              </span>

              {/* Refrig */}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: truck.refrigerationOn ? 'var(--color-text-secondary)' : 'var(--color-risk-critical)' }}>
                {truck.refrigerationOn ? 'On' : 'Off'}
              </span>

              {/* Risk badge */}
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '3px 8px', borderRadius: 4,
                background: 'var(--color-elevated)',
                fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600,
                color: rc,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: rc, flexShrink: 0 }} />
                {truck.riskLevel}
              </span>

              {/* Incident */}
              {truck.activeIncident ? (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-critical)' }}>
                  Active
                </span>
              ) : (
                <span style={{ color: 'var(--color-border)', fontSize: 12 }}>—</span>
              )}
            </div>
          )
        })}

        {visible.length === 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 160, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-sans)', fontSize: 13 }}>
            No units match filter
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: '7px 16px', background: 'var(--color-surface)', borderTop: '1px solid var(--color-border)', display: 'flex', gap: 16, alignItems: 'center', flexShrink: 0 }}>
        {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as RiskLevel[]).map(lvl => {
          const count = trucks.filter(t => t.riskLevel === lvl).length
          if (!count) return null
          return (
            <span key={lvl} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: RISK_COLOR[lvl] }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: RISK_COLOR[lvl] }}>
                {count} {lvl.charAt(0) + lvl.slice(1).toLowerCase()}
              </span>
            </span>
          )
        })}
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
          {trucks.length} total units
        </span>
      </div>
    </div>
  )
}
