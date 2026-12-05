<<<<<<< Updated upstream
import { SensorSparkline } from '../components/charts/SensorSparkline'
import { AnimatedNumber } from '../components/common/AnimatedNumber'
import { useCardStagger } from '../hooks/useDashboardMotion'
import { ShipToShelf } from '../components/map/ShipToShelf'
=======
>>>>>>> Stashed changes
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

<<<<<<< Updated upstream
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
=======
// ── KPI card ─────────────────────────────────────────────────────────────────
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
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
=======
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color: valueColor }}>
        <span>{value}</span>
        {unit && <span className="metric-unit">{unit}</span>}
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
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
=======
    <button type="button" className="sensor-row" onClick={onClick}>
>>>>>>> Stashed changes
      {/* ID + icon */}
      <span className="sensor-unit">
        {truck.vehicleType === 'vessel'
          ? <VesselIcon size={13} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
          : <TruckIcon  size={13} style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }} />
        }
        <span>{truck.id}</span>
      </span>

<<<<<<< Updated upstream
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
=======
      {/* Temperature bar */}
      <span className="sensor-bar"><span style={{ width: `${tempPct}%`, background: riskColor }} /></span>

      {/* Temp value */}
      <span className="sensor-temperature" style={{ color: riskColor }}>
        {truck.temperatureC != null ? `${truck.temperatureC.toFixed(1)}°C` : '—'}
      </span>

      {/* Risk label */}
      <span className="sensor-risk" style={{ color: riskColor }}>
        {truck.riskLevel}
>>>>>>> Stashed changes
      </span>
    </button>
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
  const lossPreventedQar = Math.round(foodLoss?.estimatedFinancialLossPrevented ?? 97_200)

  return (
<<<<<<< Updated upstream
    <div className="ops-dashboard" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>

      {/* Header */}
=======
    <div className="dashboard-page">
>>>>>>> Stashed changes
      <PageHeader
        title="Operations"
        meta={<span style={{ color: 'var(--color-text-secondary)', fontSize: 12 }}>Qatar · {new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
      >
        <ConnectionStatus connected={connected} lastEventTime={lastEventTime} />
        <NotificationBell incidents={incidents} />
      </PageHeader>

<<<<<<< Updated upstream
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
=======
      <div className="dashboard-content">
        <div className="dashboard-intro">
          <div>
            <h2>Cold-chain operations</h2>
            <p>One view of the fleet, active incidents and food at risk across Qatar.</p>
>>>>>>> Stashed changes
          </div>
          <ShipToShelf />
        </div>

        <section className="dashboard-kpis" aria-label="Fleet overview">
          <KpiCard
            label="Fleet in motion"
            value={fleetTrucks.length}
            unit={`${fleetTrucks.length === 1 ? 'truck' : 'trucks'} · ${fleetVessels.length} ${fleetVessels.length === 1 ? 'vessel' : 'vessels'}`}
          />
          <KpiCard label="Units at risk" value={atRisk} status={atRisk ? 'danger' : 'neutral'} />
          <KpiCard label="Food saved" value={foodLoss ? Math.round(foodLoss.savedKg) : 2400} unit="kg" status={foodLoss ? 'ok' : 'neutral'} />
          <KpiCard label="Loss prevented" value={`QAR ${lossPreventedQar.toLocaleString('en-US')}`} status={foodLoss ? 'ok' : 'neutral'} />
        </section>

<<<<<<< Updated upstream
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
=======
        <div className="command-grid">
          <section className="panel map-panel" aria-labelledby="network-title">
            <header className="panel-heading">
              <div>
                <h2 id="network-title">Qatar network</h2>
                <p>{fleetTrucks.length} trucks · {fleetVessels.length} vessels</p>
>>>>>>> Stashed changes
              </div>
              <span className={`live-badge${connected ? '' : ' is-offline'}`}>
                <span className="live-badge-dot" aria-hidden="true" />
                {connected ? 'Live updates' : 'Not connected'}
              </span>
            </header>
            <div className="panel-body">
              <LiveMap trucks={trucks} onTruckClick={id => navigate(`/trucks/${id}`)} />
            </div>
          </section>

          <div className="command-side">
            <section className="panel side-panel" aria-labelledby="incidents-title">
              <header className="panel-heading">
                <div>
                  <h2 id="incidents-title">Active incidents</h2>
                  <p>{openCount ? 'Highest priority first' : 'No open incidents'}</p>
                </div>
              </header>
              <div className="panel-body">
                <IncidentPanel incidents={incidents} />
              </div>
            </section>

            <section className="panel side-panel" aria-labelledby="sensors-title">
              <header className="panel-heading">
                <div>
                  <h2 id="sensors-title">Fleet conditions</h2>
                  <p>Latest temperature and risk by unit</p>
                </div>
                <ThermometerIcon size={17} style={{ color: 'var(--color-text-secondary)' }} />
              </header>
              <div className="panel-body">
                {trucks.length ? trucks.map(truck => (
                  <SensorRow key={truck.id} truck={truck} onClick={() => navigate(`/trucks/${truck.id}`)} />
                )) : <p className="empty-state">No fleet units are reporting yet.</p>}
              </div>
            </section>

            <div className="simulation-controls">
              <SimulationControls trucks={trucks} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
