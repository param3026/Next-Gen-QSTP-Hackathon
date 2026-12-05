import { useNavigate } from 'react-router-dom'
import { ShipToShelf } from '../components/map/ShipToShelf'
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

// ── KPI card ─────────────────────────────────────────────────────────────────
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
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color: valueColor }}>
        <span>{value}</span>
        {unit && <span className="metric-unit">{unit}</span>}
      </div>
    </div>
  )
}

// ── Sensor row ───────────────────────────────────────────────────────────────
function SensorRow({ truck, onClick }: {
  truck: { id: string; vehicleType?: string; temperatureC?: number | null; lastUpdated?: string; humidityPct?: number; riskLevel: string; riskScore: number; activeIncident?: boolean }
  onClick: () => void
}) {
  const riskColor =
    truck.riskLevel === 'CRITICAL' ? 'var(--color-risk-critical)' :
    truck.riskLevel === 'HIGH'     ? 'var(--color-risk-high)' :
    truck.riskLevel === 'MEDIUM'   ? 'var(--color-risk-medium)' :
                                     'var(--color-risk-low)'
  const tempPct = truck.temperatureC != null
    ? Math.max(2, Math.min(98, ((truck.temperatureC + 5) / 50) * 100))
    : 0

  return (
    <button type="button" className="sensor-row" onClick={onClick}>
      <span className="sensor-unit">
        {truck.vehicleType === 'vessel'
          ? <VesselIcon size={13} style={{ color: 'var(--color-primary)', flexShrink: 0 }} />
          : <TruckIcon  size={13} style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }} />
        }
        <span>{truck.id}</span>
      </span>
      <span className="sensor-bar"><span style={{ width: `${tempPct}%`, background: riskColor }} /></span>
      <span className="sensor-temperature" style={{ color: riskColor }}>
        {truck.temperatureC != null ? `${truck.temperatureC.toFixed(1)}°C` : '—'}
      </span>
      <span className="sensor-risk" style={{ color: riskColor }}>
        {truck.riskLevel}
      </span>
    </button>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function CommandCenter() {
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
    <div className="dashboard-page">
      <PageHeader
        title="Operations"
        meta={<span style={{ color: 'var(--color-text-secondary)', fontSize: 12 }}>Qatar · {new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
      >
        <ConnectionStatus connected={connected} lastEventTime={lastEventTime} />
        <NotificationBell incidents={incidents} />
      </PageHeader>

      <div className="dashboard-content">
        <div className="dashboard-intro">
          <div>
            <h2>Cold-chain operations</h2>
            <p>One view of the fleet, active incidents and food at risk across Qatar.</p>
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

        <div className="command-grid">
          <section className="panel map-panel" aria-labelledby="network-title">
            <header className="panel-heading">
              <div>
                <h2 id="network-title">Qatar network</h2>
                <p>{fleetTrucks.length} trucks · {fleetVessels.length} vessels</p>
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
