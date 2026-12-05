import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { GpsTrajectoryChart } from '../components/charts/GpsTrajectoryChart'
import { HumidityChart } from '../components/charts/HumidityChart'
import { ThermalExposureChart } from '../components/charts/ThermalExposureChart'
import { TemperatureChart } from '../components/charts/TemperatureChart'
import { useTelemetry } from '../hooks/useTelemetry'
import { useTruckDetail } from '../hooks/useTruckDetail'
import { ArrowLeftIcon, ThermometerIcon, DropletIcon, SpeedIcon, DoorIcon, RefrigeratorIcon, ShieldCheckIcon } from '../components/icons'

const card: React.CSSProperties = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
}

const cardHead: React.CSSProperties = {
  padding: '8px 14px',
  borderBottom: '1px solid var(--color-border)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexShrink: 0,
}

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 500 }}>
      {children}
    </span>
  )
}

function DataRow({ icon, label, value, valueColor }: {
  icon?: React.ReactNode; label: string; value: string; valueColor?: string
}) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '6px 0',
      borderBottom: '1px solid var(--color-border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {icon && <span style={{ color: 'var(--color-text-secondary)', display: 'flex' }}>{icon}</span>}
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)' }}>{label}</span>
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500, color: valueColor ?? 'var(--color-text-primary)' }}>
        {value}
      </span>
    </div>
  )
}

export function TruckDetail() {
  const { id = '' } = useParams<{ id: string }>()
  const { data, isError } = useTruckDetail(id)
  const { data: telemetry = [], isError: telemetryError } = useTelemetry(id)
  const [showReasoning, setShowReasoning] = useState(false)

  if (isError && !data) return <p role="alert">Vehicle data unavailable. <Link to="/fleet">Return to fleet</Link></p>
  if (!data) {
    return <LoadingSpinner size={48} label="Loading truck data…" fullPage />
  }

  const { truck, batch, prediction, recommendation } = data
  const riskColor =
    prediction.riskLevel === 'CRITICAL' ? 'var(--color-risk-critical)' :
    prediction.riskLevel === 'HIGH'     ? 'var(--color-risk-high)' :
    prediction.riskLevel === 'MEDIUM'   ? 'var(--color-risk-medium)' :
                                          'var(--color-risk-low)'
  const tempPct = Math.min(100, Math.max(0, ((truck.temperatureC ?? 0) / 14) * 100))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>

      {/* Header */}
      <PageHeader
        title={truck.id}
        leading={
          <Link to="/fleet" style={{ display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', textDecoration: 'none' }}>
            <ArrowLeftIcon size={13} />
            Fleet
          </Link>
        }
        meta={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              padding: '3px 9px', borderRadius: 4,
              background: 'var(--color-elevated)',
              fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600,
              color: riskColor,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: riskColor, flexShrink: 0 }} />
              {prediction.riskLevel} · {prediction.riskScore}
            </span>
            {truck.doorOpen && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: 'var(--color-risk-critical)' }}>
                Door open
              </span>
            )}
            {!truck.refrigerationOn && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: 'var(--color-risk-critical)' }}>
                Refrig off
              </span>
            )}
          </div>
        }
      />

      {/* Body */}
      <div className="vehicle-detail-body" style={{
        flex: 1, minHeight: 0, display: 'grid',
        gridTemplateColumns: '256px minmax(0,1fr)',
        gap: 8, padding: '10px 16px',
        overflow: 'hidden',
      }}>

        {/* Left column */}
        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>

          {/* Cargo */}
          <div style={card}>
            <div style={cardHead}>
              <CardLabel>Cargo</CardLabel>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-primary)' }}>{batch.id}</span>
            </div>
            <div style={{ padding: '11px 14px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 3 }}>
                {batch.product}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)' }}>
                {batch.quantityKg} kg · {batch.safeMinTempC}°C – {batch.safeMaxTempC}°C
              </div>
            </div>
          </div>

          {/* Live temperature */}
          <div style={card}>
            <div style={cardHead}>
              <CardLabel>Live temperature</CardLabel>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>SENSOR</span>
            </div>
            <div style={{ padding: '12px 14px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'clamp(28px, 8vw, 42px)', fontWeight: 700, lineHeight: 1, color: riskColor, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {truck.temperatureC != null ? `${truck.temperatureC.toFixed(2)}°C` : '—'}
              </div>
              {truck.temperatureC != null && truck.temperatureC > batch.safeMaxTempC && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: 'var(--color-risk-critical)', marginTop: 4 }}>
                  +{(truck.temperatureC - batch.safeMaxTempC).toFixed(1)}°C above safe max
                </div>
              )}
              <div style={{ marginTop: 10, height: 4, background: 'var(--color-elevated)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${tempPct}%`, background: riskColor, borderRadius: 2, transition: 'width 1s ease' }} />
              </div>
            </div>
          </div>

          {/* Readings */}
          <div style={card}>
            <div style={cardHead}>
              <CardLabel>Sensor readings</CardLabel>
              <time dateTime={telemetry.at(-1)?.timestamp}>{telemetryError ? 'Feed unavailable' : telemetry.at(-1) ? new Date(telemetry.at(-1)!.timestamp).toLocaleTimeString() : 'Awaiting readings'}</time>
            </div>
            <div style={{ padding: '4px 14px 10px' }}>
              <DataRow icon={<DropletIcon size={12} />}      label="Humidity"       value={`${truck.humidityPct}% RH`} />
              <DataRow icon={<SpeedIcon size={12} />}        label="Speed"          value={`${truck.speedKmh} km/h`} />
              <DataRow                                        label="G-Force"        value={truck.gForce != null ? `${truck.gForce.toFixed(2)} g` : '—'} />
              <DataRow icon={<DoorIcon size={12} />}         label="Door"           value={truck.doorOpen ? 'Open' : 'Closed'} valueColor={truck.doorOpen ? 'var(--color-risk-critical)' : undefined} />
              <DataRow icon={<RefrigeratorIcon size={12} />} label="Refrigeration"  value={truck.refrigerationOn ? 'On' : 'Off'} valueColor={!truck.refrigerationOn ? 'var(--color-risk-critical)' : undefined} />
              <DataRow icon={<ShieldCheckIcon size={12} />}  label="Spoilage prob." value={prediction.spoilageProbability != null ? `${(prediction.spoilageProbability * 100).toFixed(0)}%` : '—'} valueColor={prediction.spoilageProbability > 0.5 ? riskColor : undefined} />
              <DataRow icon={<ThermometerIcon size={12} />}  label="Remaining safe" value={prediction.remainingShelfLifeHours != null ? `${prediction.remainingShelfLifeHours}h` : '—'} />
              <DataRow                                        label="Thermal exp."   value={prediction.thermalExposure != null ? `${prediction.thermalExposure.toFixed(2)} °C·h` : '—'} valueColor={prediction.thermalExposure > 35 ? 'var(--color-risk-high)' : undefined} />
              {/* AI confidence */}
              <div style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)' }}>AI confidence</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-primary)' }}>
                    {prediction.confidence != null ? `${(prediction.confidence * 100).toFixed(0)}%` : '—'}
                  </span>
                </div>
                <div style={{ height: 4, background: 'var(--color-elevated)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${(prediction.confidence ?? 0) * 100}%`, background: 'var(--color-primary)', borderRadius: 2, transition: 'width 1.2s ease' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Recommendation */}
          {recommendation && <div style={card}>
            <div style={cardHead}>
              <CardLabel>Recommended action</CardLabel>
            </div>
            <div style={{ padding: '11px 14px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>
                {recommendation.action}
              </div>
              {recommendation.destinationId && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-primary)', marginBottom: 8 }}>
                  → {recommendation.destinationId}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 12px' }}>
                {recommendation.etaMinutes != null && (
                  <><span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)' }}>ETA</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{recommendation.etaMinutes} min</span></>
                )}
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)' }}>Food saved</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-low)' }}>{recommendation.foodSavedKg} kg</span>
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)' }}>Expected loss</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-medium)' }}>{recommendation.expectedLossPercent}%</span>
              </div>
              <button
                onClick={() => setShowReasoning(v => !v)}
                style={{ marginTop: 10, fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                {showReasoning ? '▾' : '▸'} AI reasoning
              </button>
              <div style={{ overflow: 'hidden', maxHeight: showReasoning ? 300 : 0, transition: 'max-height 0.28s ease' }}>
                <div style={{ marginTop: 8, padding: '10px 11px', borderRadius: 5, background: 'var(--color-elevated)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-secondary)', marginBottom: 5 }}>AI-EXPLAINED</div>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-primary)', lineHeight: 1.65, margin: 0 }}>
                    {recommendation.reasoning}
                  </p>
                </div>
              </div>
            </div>
          </div>}
        </div>

        {/* Right column — charts */}
        <div className="vehicle-charts" style={{ display: 'grid', gridTemplateRows: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)', gap: 8, minHeight: 0 }}>
          {[
            { label: 'Temperature (°C)',        chart: <TemperatureChart data={telemetry} safeMinTempC={batch.safeMinTempC} safeMaxTempC={batch.safeMaxTempC} fill /> },
            { label: 'Humidity (%)',             chart: <HumidityChart data={telemetry} fill /> },
          ].map(({ label, chart }, i) => (
            <div key={label} style={{ ...card, animation: `slide-in-up 0.35s ease-out ${i * 80}ms both` }}>
              <div style={cardHead}><CardLabel>{label}</CardLabel></div>
              <div style={{ flex: 1, minHeight: 0, padding: '4px 0' }}>{chart}</div>
            </div>
          ))}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, minHeight: 0 }}>
            {[
              { label: 'GPS trajectory',          chart: <GpsTrajectoryChart data={telemetry} fill /> },
              { label: 'Thermal exposure (°C·h)', chart: <ThermalExposureChart data={telemetry} safeMaxTempC={batch.safeMaxTempC} fill /> },
            ].map(({ label, chart }, i) => (
              <div key={label} style={{ ...card, animation: `slide-in-up 0.35s ease-out ${(i + 2) * 80}ms both` }}>
                <div style={cardHead}><CardLabel>{label}</CardLabel></div>
                <div style={{ flex: 1, minHeight: 0, padding: '4px 0' }}>{chart}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
