import { SensorSparkline } from '../components/charts/SensorSparkline'
import { AnimatedNumber } from '../components/common/AnimatedNumber'
import { useCardStagger } from '../hooks/useDashboardMotion'
import { ShipToShelf } from '../components/map/ShipToShelf'
import { useNavigate } from 'react-router-dom'
import { ConnectionStatus } from '../components/common/ConnectionStatus'
import { NotificationBell } from '../components/common/NotificationBell'
import { PageHeader } from '../components/layout/PageHeader'
import { IncidentPanel } from '../components/incident/IncidentPanel'
import { LiveMap } from '../components/map/LiveMap'
import { SimulationControls } from '../components/simulation/SimulationControls'
import { useIncidents } from '../hooks/useIncidents'
import { useTrucks } from '../hooks/useTrucks'
import { useWsStatus } from '../hooks/WebSocketProvider'
import { useFoodLossAnalytics } from '../api/hooks/useAnalytics'
import { TruckIcon, VesselIcon, ThermometerIcon } from '../components/icons'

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
function KpiCard({ label, value, unit, status }: {
  label: string
  value: string | number
  unit?: string
  status?: 'ok' | 'warn' | 'danger' | 'neutral'
}) {
  const valueColor =
    status === 'ok'     ? 'var(--color-risk-low)' :
    status === 'warn'   ? 'var(--color-risk-medium)' :
    status === 'danger' ? 'var(--color-risk-critical)' :
                          'var(--color-text-primary)'
  return (
    <div style={{
      ...card,
      padding: '14px 16px',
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
          {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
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
  truck: { id: string; vehicleType?: string; temperatureC?: number | null; lastUpdated?: string; humidityPct?: number; riskLevel: string; riskScore: number; activeIncident?: boolean }
  onClick: () => void
}) {
  const riskColor =
    truck.riskLevel === 'CRITICAL' ? 'var(--color-risk-critical)' :
    truck.riskLevel === 'HIGH'     ? 'var(--color-risk-high)' :
    truck.riskLevel === 'MEDIUM'   ? 'var(--color-risk-medium)' :
                                     'var(--color-risk-low)'

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      style={{
        display: 'grid',
        gridTemplateColumns: '52px 1fr 60px 65px',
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

      <SensorSparkline timestamp={truck.lastUpdated} temperature={truck.temperatureC} color={riskColor} />

      {/* Temp value */}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, textAlign: 'right', color: riskColor }}>
        {truck.temperatureC != null ? `${truck.temperatureC.toFixed(2)}°C` : '—'}
      </span>

      {/* Risk label */}
      <span style={{
        fontFamily: 'var(--font-display)',
        fontSize: 10,
        fontWeight: 600,
        color: riskColor,
        textAlign: 'right',
      }}>
        <time dateTime={truck.lastUpdated}>{truck.lastUpdated ? new Date(truck.lastUpdated).toLocaleTimeString([], { hour12: false }) : 'Awaiting'}</time>
      </span>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function CommandCenter() {
  const cards = useCardStagger()
  const navigate = useNavigate()
  const { data: trucks = [] } = useTrucks()
  const { data: incidents = [] } = useIncidents()
  const { data: foodLoss } = useFoodLossAnalytics()
  const { connected, lastEventTime } = useWsStatus()

  const atRisk       = new Set([...(foodLoss?.activeRiskIds ?? []), ...trucks.filter(t => t.riskLevel === 'HIGH' || t.riskLevel === 'CRITICAL').map(t => t.id)]).size
  const openCount    = incidents.filter(i => i.status === 'OPEN').length
  const fleetTrucks  = trucks.filter(t => t.vehicleType !== 'vessel')
  const fleetVessels = trucks.filter(t => t.vehicleType === 'vessel')

  return (
    <div className="ops-dashboard" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>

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
      <div className="ops-metrics" ref={cards} style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, padding: '10px 16px 0' }}>
        <KpiCard
          label="Fleet active"
          value={`${fleetTrucks.length}T · ${fleetVessels.length}V`}
          status="neutral"
        />
        <KpiCard
          label="At risk"
          value={atRisk}
          unit={atRisk > 0 ? `open incident${openCount !== 1 ? 's' : ''}: ${openCount}` : undefined}
          status={atRisk > 0 ? 'danger' : 'neutral'}
        />
        <KpiCard
          label="Food saved"
          value={foodLoss ? Math.round(foodLoss.savedKg) : '—'}
          unit="kg"
          status={foodLoss ? 'ok' : 'neutral'}
        />
        <KpiCard
          label="Loss prevented"
          value={foodLoss ? Math.round(foodLoss.estimatedFinancialLossPrevented) : '—'}
          unit="QAR"
          status={foodLoss ? 'ok' : 'neutral'}
        />
      </div>

      {/* Main grid */}
      <div className="ops-columns" style={{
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
            {trucks.length > 0 && <LiveMap trucks={trucks} onTruckClick={id => navigate(`/trucks/${id}`)} />}
          </div>
          <ShipToShelf />
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>

          {/* Incidents */}
          <div style={{ ...card, maxHeight: '44%', display: 'flex', flexDirection: 'column' }}>
            <div style={cardHead}>
              <SectionLabel>Active incidents</SectionLabel>
              <a href="/impact#incident-history">Past incidents →</a>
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
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>TEMP · LAST SAMPLE</span>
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
