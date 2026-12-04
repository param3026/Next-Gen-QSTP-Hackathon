import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConnectionStatus } from '../components/common/ConnectionStatus'
import { NotificationBell } from '../components/common/NotificationBell'
import { PageHeader } from '../components/layout/PageHeader'
import { IncidentPanel } from '../components/incident/IncidentPanel'
import { LiveMap } from '../components/map/LiveMap'
import { SimulationControls } from '../components/simulation/SimulationControls'
import { useIncidents } from '../hooks/useIncidents'
import { useTrucks } from '../hooks/useTrucks'
import { useWebSocket } from '../hooks/useWebSocket'
import { useFoodLossAnalytics } from '../api/hooks/useAnalytics'
import { TruckIcon, VesselIcon, ThermometerIcon } from '../components/icons'

// Smooth count-up: animates a numeric value from 0 → target over ~700 ms.
function useCountUp(target: number, duration = 700) {
  const [display, setDisplay] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const start = prev.current
    const delta = target - start
    if (delta === 0) return
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      setDisplay(Math.round(start + delta * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
      else prev.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return display
}

// ── Shared card shell ─────────────────────────────────────────────────────────
const card: React.CSSProperties = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  overflow: 'hidden',
}

const cardHead: React.CSSProperties = {
  padding: '8px 14px',
  borderBottom: '1px solid var(--color-border)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      fontFamily: 'var(--font-display)',
      fontSize: 11,
      fontWeight: 500,
      color: 'var(--color-text-secondary)',
    }}>
      {children}
    </span>
  )
}

// ── KPI card — count-up animation on value change ────────────────────────────
function KpiCard({ label, value, unit, status, index = 0 }: {
  label: string
  value: string | number
  unit?: string
  status?: 'ok' | 'warn' | 'danger' | 'neutral'
  index?: number
}) {
  const numeric = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.]/g, '')) || 0
  const animated = useCountUp(numeric)
  const displayValue = typeof value === 'number'
    ? animated
    : String(value).replace(/\d+/, String(animated))

  const valueColor =
    status === 'ok'     ? 'var(--color-risk-low)' :
    status === 'warn'   ? 'var(--color-risk-medium)' :
    status === 'danger' ? 'var(--color-risk-critical)' :
                          'var(--color-text-primary)'
  return (
    <div style={{
      ...card,
      padding: '14px 16px',
      animation: `slide-in-up 0.3s ease-out ${index * 60}ms both`,
    }}>
      <div style={{
        fontFamily: 'var(--font-sans)',
        fontSize: 11,
        color: 'var(--color-text-secondary)',
        marginBottom: 6,
      }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: 28,
          fontWeight: 700,
          lineHeight: 1,
          color: valueColor,
          transition: 'color 0.4s ease',
        }}>
          {displayValue}
        </span>
        {unit && (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--color-text-secondary)' }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  )
}

// ── Sensor row — SVG icon, temp bar, risk label ───────────────────────────────
function SensorRow({ truck, onClick }: {
  truck: { id: string; vehicleType?: string; temperatureC?: number | null; riskLevel: string; riskScore: number; activeIncident?: boolean }
  onClick: () => void
}) {
  const riskColor =
    truck.riskLevel === 'CRITICAL' ? 'var(--color-risk-critical)' :
    truck.riskLevel === 'HIGH'     ? 'var(--color-risk-high)' :
    truck.riskLevel === 'MEDIUM'   ? 'var(--color-risk-medium)' :
                                     'var(--color-risk-low)'

  const tempPct = Math.min(100, Math.max(0, ((truck.temperatureC ?? 0) / 14) * 100))

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      style={{
        display: 'grid',
        gridTemplateColumns: '52px 1fr 54px 70px',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        cursor: 'pointer',
        borderRadius: 4,
        transition: 'background 0.1s',
        outline: 'none',
      }}
      onMouseEnter={e => ((e.currentTarget as HTMLDivElement).style.background = 'var(--color-elevated)')}
      onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.background = 'transparent')}
    >
      {/* ID + icon */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        {truck.vehicleType === 'vessel'
          ? <VesselIcon size={13} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
          : <TruckIcon  size={13} style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }} />
        }
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-text-primary)' }}>
          {truck.id}
        </span>
      </div>

      {/* Temperature bar */}
      <div style={{ height: 4, background: 'var(--color-elevated)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${tempPct}%`, background: riskColor, borderRadius: 2, transition: 'width 0.9s cubic-bezier(0.4,0,0.2,1), background 0.4s ease', animation: 'bar-fill-in 0.9s cubic-bezier(0.4,0,0.2,1) both' }} />
      </div>

      {/* Temp value */}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, textAlign: 'right', color: riskColor }}>
        {truck.temperatureC != null ? `${truck.temperatureC.toFixed(1)}°C` : '—'}
      </span>

      {/* Risk label */}
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: 10,
        fontWeight: 600,
        color: riskColor,
        textAlign: 'right',
      }}>
        {truck.riskLevel}
      </span>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function CommandCenter() {
  const navigate = useNavigate()
  const { data: trucks = [] } = useTrucks()
  const { data: incidents = [] } = useIncidents()
  const { data: foodLoss } = useFoodLossAnalytics()
  const { connected, lastEventTime } = useWebSocket()

  const atRisk       = trucks.filter(t => t.riskLevel === 'HIGH' || t.riskLevel === 'CRITICAL').length
  const openCount    = incidents.filter(i => i.status === 'OPEN').length
  const fleetTrucks  = trucks.filter(t => t.vehicleType !== 'vessel')
  const fleetVessels = trucks.filter(t => t.vehicleType === 'vessel')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>

      {/* Header */}
      <PageHeader
        title="Command Center"
        meta={
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)' }}>
            {new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </span>
        }
      >
        <ConnectionStatus connected={connected} lastEventTime={lastEventTime} />
        <NotificationBell incidents={incidents} />
      </PageHeader>

      {/* KPI strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, padding: '10px 16px 0' }}>
        <KpiCard index={0}
          label="Fleet active"
          value={`${fleetTrucks.length}T · ${fleetVessels.length}V`}
          status="neutral"
        />
        <KpiCard index={1}
          label="At risk"
          value={atRisk}
          unit={atRisk > 0 ? `open incident${openCount !== 1 ? 's' : ''}: ${openCount}` : undefined}
          status={atRisk > 0 ? 'danger' : 'neutral'}
        />
        <KpiCard index={2}
          label="Food saved"
          value={foodLoss ? Math.round(foodLoss.savedKg) : 2400}
          unit="kg"
          status={foodLoss ? 'ok' : 'neutral'}
        />
        <KpiCard index={3}
          label="Loss prevented"
          value={foodLoss ? `QAR ${Math.round(foodLoss.estimatedFinancialLossPrevented / 1000)}k` : 'QAR 97k'}
          status={foodLoss ? 'ok' : 'neutral'}
        />
      </div>

      {/* Main grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0,62fr) minmax(0,38fr)',
        gap: 8,
        padding: '8px 16px 10px',
        flex: 1,
        minHeight: 0,
      }}>

        {/* Map */}
        <div style={{ ...card, display: 'flex', flexDirection: 'column' }}>
          <div style={{ ...cardHead }}>
            <SectionLabel>Live map — Qatar</SectionLabel>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{
                  display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
                  background: connected ? 'var(--color-risk-low)' : 'var(--color-risk-critical)',
                  animation: connected ? 'live-pulse 2s ease-in-out infinite' : 'none',
                }} />
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600,
                  color: connected ? 'var(--color-risk-low)' : 'var(--color-risk-critical)',
                }}>
                  {connected ? 'LIVE' : 'OFFLINE'}
                </span>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
                {fleetTrucks.length} trucks · {fleetVessels.length} vessels
              </span>
            </div>
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <LiveMap trucks={trucks} onTruckClick={id => navigate(`/trucks/${id}`)} />
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>

          {/* Incidents */}
          <div style={{ ...card, maxHeight: '44%', display: 'flex', flexDirection: 'column' }}>
            <div style={cardHead}>
              <SectionLabel>Active incidents</SectionLabel>
              {openCount > 0 && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-critical)' }}>
                  {openCount} open
                </span>
              )}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }}>
              <IncidentPanel incidents={incidents} />
            </div>
          </div>

          {/* Sensor monitoring */}
          <div style={{ ...card, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={cardHead}>
              <SectionLabel>Sensor monitoring</SectionLabel>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--color-text-secondary)' }}>
                <ThermometerIcon size={12} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>TEMP · RISK</span>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 2px' }}>
              {trucks.map(truck => (
                <SensorRow
                  key={truck.id}
                  truck={truck}
                  onClick={() => navigate(`/trucks/${truck.id}`)}
                />
              ))}
            </div>
          </div>

          {/* Sim controls */}
          <SimulationControls trucks={trucks} />
        </div>
      </div>
    </div>
  )
}
