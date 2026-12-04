import { AnimatedNumber } from '../components/common/AnimatedNumber'
import { FoodLossChart } from '../components/charts/FoodLossChart'
import { useCardStagger } from '../hooks/useDashboardMotion'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { useFoodLossAnalytics } from '../api/hooks/useAnalytics'
import { useIncidents } from '../hooks/useIncidents'
import { useTrucks } from '../hooks/useTrucks'
import { SearchIcon } from '../components/icons'
import type { IncidentStatus } from '../types'

// ── Historical records ────────────────────────────────────────────────────────
const HISTORY: Array<{
  id: string; truckId: string; batchId: string; type: string; severity: string
  message: string; createdAt: string; status: IncidentStatus
  resolution?: string; foodSavedKg?: number
}> = [
  { id: 'INC-4903', truckId: 'T101', batchId: 'BEF-2031', type: 'TEMPERATURE_EXCURSION', severity: 'HIGH',     status: 'RESOLVED', message: 'T101 beef batch exceeded 7°C for 22 min.',               createdAt: new Date(Date.now() - 4 * 86400_000).toISOString(),  resolution: 'Diverted to WH01 · QA cleared',               foodSavedKg: 310 },
  { id: 'INC-4897', truckId: 'T103', batchId: 'FSH-3042', type: 'REFRIGERATION_FAILURE', severity: 'CRITICAL', status: 'RESOLVED', message: 'T103 refrigeration unit failed on Al Rayyan highway.', createdAt: new Date(Date.now() - 6 * 86400_000).toISOString(),  resolution: 'Emergency divert · reserve released',             foodSavedKg: 0 },
  { id: 'INC-4885', truckId: 'T104', batchId: 'VEG-5062', type: 'DOOR_LEFT_OPEN',        severity: 'MEDIUM',   status: 'RESOLVED', message: 'T104 door triggered at Msheireb (40°C ambient).',       createdAt: new Date(Date.now() - 9 * 86400_000).toISOString(),  resolution: 'Door secured · no product loss',               foodSavedKg: 420 },
  { id: 'INC-4870', truckId: 'V001', batchId: 'DRY-4051', type: 'TRAFFIC_DELAY',         severity: 'LOW',      status: 'RESOLVED', message: 'MV Al Daayen delayed 18 h at Hamad Port congestion.',  createdAt: new Date(Date.now() - 12 * 86400_000).toISOString(), resolution: 'Reserve released from RES-USL · no spoilage',  foodSavedKg: 600 },
  { id: 'INC-4852', truckId: 'T102', batchId: 'CHK-1029', type: 'TEMPERATURE_EXCURSION', severity: 'HIGH',     status: 'RESOLVED', message: 'T102 chicken rose to 6.8°C due to door handling.',      createdAt: new Date(Date.now() - 15 * 86400_000).toISOString(), resolution: 'Priority delivery to Al Meera · 480 kg cleared', foodSavedKg: 480 },
  { id: 'INC-4830', truckId: 'T105', batchId: 'BEF-2031', type: 'TRAFFIC_DELAY',         severity: 'LOW',      status: 'RESOLVED', message: 'T105 delayed 2 h at Salwa Road construction.',         createdAt: new Date(Date.now() - 18 * 86400_000).toISOString(), resolution: 'Route rerouted · on time',                     foodSavedKg: 320 },
  { id: 'INC-4810', truckId: 'T103', batchId: 'VEG-5062', type: 'COMBINED_FAILURE',      severity: 'CRITICAL', status: 'RESOLVED', message: 'T103 compressor overload + door seal failure (42°C).',  createdAt: new Date(Date.now() - 22 * 86400_000).toISOString(), resolution: 'Al Khor FRM-BLD local ramp · 390 kg sourced',  foodSavedKg: 390 },
]

const INVENTORY = [
  { batchId: 'CHK-1029', product: 'Fresh Chicken',    location: 'T102',    qty: 500,  risk: 'CRITICAL', rec: 'DIVERT',   truckId: 'T102' },
  { batchId: 'BEF-2031', product: 'Fresh Beef',       location: 'T104',    qty: 320,  risk: 'MEDIUM',   rec: 'MONITOR',  truckId: 'T104' },
  { batchId: 'CHK-2041', product: 'Fresh Chicken',    location: 'T101',    qty: 480,  risk: 'LOW',      rec: 'MONITOR',  truckId: 'T101' },
  { batchId: 'MSH-0088', product: 'Mutton',           location: 'T105',    qty: 290,  risk: 'LOW',      rec: 'MONITOR',  truckId: 'T105' },
  { batchId: 'FSH-3042', product: 'Fresh Fish',       location: 'WH01',    qty: 180,  risk: 'LOW',      rec: 'HOLD',     truckId: undefined },
  { batchId: 'DRY-4051', product: 'Dairy — Milk',     location: 'V001',    qty: 600,  risk: 'LOW',      rec: 'MONITOR',  truckId: undefined },
  { batchId: 'VEG-5062', product: 'Mixed Vegetables', location: 'WH02',    qty: 420,  risk: 'LOW',      rec: 'HOLD',     truckId: undefined },
  { batchId: 'RES-USL',  product: 'Chicken Reserve',  location: 'RES-USL', qty: 2800, risk: 'LOW',      rec: 'RESERVE',  truckId: undefined },
  { batchId: 'FRM-BLD',  product: 'Al Khor Veg',      location: 'FRM-BLD', qty: 940,  risk: 'LOW',      rec: 'LOCAL',    truckId: undefined },
]

const RISK_COLOR: Record<string, string> = {
  CRITICAL: 'var(--color-risk-critical)',
  HIGH:     'var(--color-risk-high)',
  MEDIUM:   'var(--color-risk-medium)',
  LOW:      'var(--color-risk-low)',
}

const REC_LABEL: Record<string, string> = {
  DIVERT: 'Divert', MONITOR: 'Monitor', HOLD: 'Hold', RESERVE: 'Reserve', LOCAL: 'Local',
}

function timeAgo(ts: string) {
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60000)
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.floor(m / 60)}h ago`
  return `${Math.floor(m / 1440)}d ago`
}

// ── KPI card — plain white, number carries color only when status warrants it ─
function KpiCard({ label, value, unit, sub, valueColor }: {
  label: string; value: number; unit?: string; sub?: string; valueColor?: string
}) {
  return (
    <div style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 6, padding: '14px 16px',
    }}>
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, lineHeight: 1, color: valueColor ?? 'var(--color-text-primary)' }}>
          <AnimatedNumber value={value} />
        </span>
        {unit && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)' }}>{unit}</span>}
      </div>
      {sub && <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', marginTop: 3 }}>{sub}</div>}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export function Impact() {
  const cards = useCardStagger()
  const navigate = useNavigate()
  const { data: foodLoss } = useFoodLossAnalytics()
  const { data: liveIncidents = [] } = useIncidents()
  const { data: trucks = [] } = useTrucks()
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL')
  const [invSearch, setInvSearch] = useState('')

  const allHistory = useMemo(() => {
    const resolved = liveIncidents
      .filter(i => i.status === 'RESOLVED')
      .map(i => ({ id: i.id, truckId: i.truckId, batchId: i.batchId, type: i.type, severity: i.severity, message: i.message, createdAt: i.createdAt, status: i.status as IncidentStatus }))
    return [...resolved, ...HISTORY].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [liveIncidents])

  const filteredHistory = historyFilter === 'ALL' ? allHistory : allHistory.filter(i => i.severity === historyFilter)
  const filteredInv = INVENTORY.filter(b =>
    !invSearch || [b.product, b.batchId, b.location].some(v => v.toLowerCase().includes(invSearch.toLowerCase()))
  )

  const totalSavedKg = HISTORY.reduce((s, i) => s + (i.foodSavedKg ?? 0), 0) + (foodLoss ? Math.round(foodLoss.savedKg) : 0)
  const lossPrevented = foodLoss ? Math.round(foodLoss.estimatedFinancialLossPrevented) : HISTORY.reduce((s, i) => s + (i.foodSavedKg ?? 0) * 42, 0)
  const co2e = Math.round(totalSavedKg * 2.5)
  const totalInvKg = INVENTORY.reduce((s, b) => s + b.qty, 0)
  const atRisk = trucks.filter(t => t.riskLevel === 'HIGH' || t.riskLevel === 'CRITICAL').length

  const panelStyle: React.CSSProperties = {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 6, overflow: 'hidden', display: 'flex', flexDirection: 'column',
  }
  const panelHead: React.CSSProperties = {
    padding: '8px 14px', borderBottom: '1px solid var(--color-border)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>
      <PageHeader title="Impact & History" />

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>

        {/* KPI row */}
        <div ref={cards} style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8 }}>
          <KpiCard label="Food saved"       value={totalSavedKg} unit="kg"  valueColor="var(--color-risk-low)"  sub="cumulative" />
          <KpiCard label="Loss prevented"   value={lossPrevented} unit="QAR"      valueColor="var(--color-risk-low)"  sub="financial" />
          <KpiCard label="CO₂e avoided"     value={co2e}          unit="kg"  sub="~2.5× food saved" />
          <KpiCard label="Total inventory"  value={totalInvKg}     unit="kg"  sub={`${INVENTORY.length} batches`} />
          <KpiCard label="At risk now"      value={atRisk}                          valueColor={atRisk > 0 ? 'var(--color-risk-high)' : undefined} sub={atRisk > 0 ? 'vehicles' : 'All clear'} />
        </div>

        <FoodLossChart />

        {/* Two-column: Inventory | History */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,0.85fr)', gap: 10, minHeight: 245, flex: 1 }}>

          {/* Inventory */}
          <div style={panelStyle}>
            <div style={panelHead}>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Live inventory</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--color-elevated)', border: '1px solid var(--color-border)', borderRadius: 4, padding: '3px 8px' }}>
                <SearchIcon size={11} style={{ color: 'var(--color-text-secondary)' }} />
                <input
                  type="text" placeholder="Search…" value={invSearch}
                  onChange={e => setInvSearch(e.target.value)}
                  style={{ fontFamily: 'var(--font-sans)', fontSize: 11, border: 'none', background: 'transparent', color: 'var(--color-text-primary)', outline: 'none', width: 130 }}
                />
              </div>
            </div>

            {/* Table col headers */}
            <div style={{ display: 'grid', gridTemplateColumns: '86px 1fr 68px 68px 70px 80px', padding: '6px 14px', gap: 8, background: 'var(--color-elevated)', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
              {['Batch', 'Product', 'Location', 'Qty', 'Risk', 'Status'].map(h => (
                <span key={h} style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', fontWeight: 500 }}>{h}</span>
              ))}
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {filteredInv.map((b, i) => {
                const rc = RISK_COLOR[b.risk] ?? 'var(--color-text-secondary)'
                return (
                  <div
                    key={b.batchId}
                    onClick={() => b.truckId && navigate(`/trucks/${b.truckId}`)}
                    style={{
                      display: 'grid', gridTemplateColumns: '86px 1fr 68px 68px 70px 80px',
                      padding: '7px 14px', gap: 8, alignItems: 'center',
                      borderBottom: '1px solid var(--color-border)',
                      cursor: b.truckId ? 'pointer' : 'default',
                      transition: 'background 0.1s',
                      animation: `slide-in-up 0.18s ease-out ${Math.min(i * 25, 150)}ms both`,
                    }}
                    onMouseEnter={e => { if (b.truckId) (e.currentTarget as HTMLDivElement).style.background = 'var(--color-elevated)' }}
                    onMouseLeave={e => ((e.currentTarget as HTMLDivElement).style.background = 'transparent')}
                  >
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-primary)' }}>{b.batchId}</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.product}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--color-text-secondary)' }}>{b.location}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{b.qty} kg</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: rc }}>{b.risk.charAt(0) + b.risk.slice(1).toLowerCase()}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>{REC_LABEL[b.rec] ?? b.rec}</span>
                  </div>
                )
              })}
            </div>

            <div style={{ padding: '6px 14px', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', background: 'var(--color-elevated)', flexShrink: 0 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
                {filteredInv.length} batches · {totalInvKg.toLocaleString()} kg
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                SYNTHETIC+CALCULATED
              </span>
            </div>
          </div>

          {/* History */}
          <div style={panelStyle}>
            <div style={panelHead}>
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 500 }}>Incident history</span>
              <div style={{ display: 'flex', gap: 3 }}>
                {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(lvl => {
                  const isActive = historyFilter === lvl
                  return (
                    <button key={lvl} onClick={() => setHistoryFilter(lvl)} style={{
                      padding: '3px 7px', borderRadius: 4,
                      border: `1px solid ${isActive ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: isActive ? 'var(--color-primary)' : 'transparent',
                      color: isActive ? '#fff' : 'var(--color-text-secondary)',
                      fontFamily: 'var(--font-display)', fontSize: 9, fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.12s',
                    }}>
                      {lvl}
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              {filteredHistory.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 100, fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  No incidents in this filter
                </div>
              ) : filteredHistory.map((inc, i) => {
                const sc = RISK_COLOR[inc.severity] ?? 'var(--color-text-secondary)'
                // Left border ONLY for items still open — it communicates active state, not decoration
                const isOpen = inc.status === 'OPEN'
                return (
                  <div key={inc.id} style={{
                    padding: '9px 14px',
                    borderBottom: '1px solid var(--color-border)',
                    borderLeft: isOpen ? `2px solid ${sc}` : '2px solid transparent',
                    animation: `slide-in-up 0.18s ease-out ${Math.min(i * 20, 140)}ms both`,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: sc }}>{inc.severity.charAt(0) + inc.severity.slice(1).toLowerCase()}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>{inc.id}</span>
                        <span style={{
                          fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 600, padding: '1px 5px', borderRadius: 3,
                          color: isOpen ? 'var(--color-risk-critical)' : 'var(--color-text-secondary)',
                          background: isOpen ? 'var(--color-elevated)' : 'transparent',
                        }}>
                          {inc.status.charAt(0) + inc.status.slice(1).toLowerCase()}
                        </span>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
                        {timeAgo(inc.createdAt)}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>
                      {inc.truckId} · {inc.type.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase())}
                    </div>
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                      {inc.message}
                    </div>
                    {'resolution' in inc && inc.resolution && (
                      <div style={{ marginTop: 3, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-risk-low)' }}>
                        {inc.resolution}
                        {'foodSavedKg' in inc && inc.foodSavedKg != null && inc.foodSavedKg > 0 && (
                          <span style={{ marginLeft: 8 }}>· {inc.foodSavedKg} kg saved</span>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div style={{ padding: '6px 14px', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', background: 'var(--color-elevated)', flexShrink: 0 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
                {filteredHistory.length} records · {allHistory.filter(i => i.status === 'RESOLVED').length} resolved
              </span>
              <button onClick={() => navigate('/disruptions')} style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                Shock response →
              </button>
            </div>
          </div>
        </div>

        {/* Strategic nodes */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
          {[
            { title: 'Strategic reserve', id: 'RES-USL', qty: '2,800 kg', product: 'Chicken (frozen)',  doc: 11.2, status: 'Adequate' },
            { title: 'Local production',  id: 'FRM-BLD', qty: '940 kg',   product: 'Fresh vegetables',  doc: null,     status: 'Ramping' },
            { title: 'Port buffer zone',  id: 'HAM-PORT',qty: '12,400 kg',product: 'Multi-category',    doc: 4.8,  status: 'Adequate' },
          ].map(node => (
            <div key={node.id} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 6, padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 500 }}>{node.title}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-low)' }}>{node.status}</span>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 2 }}>{node.qty}</div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 10 }}>{node.product}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--color-border)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>{node.id}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
                  {node.doc != null && <>Days of cover: <AnimatedNumber value={node.doc} decimals={1} />d</>}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
