import { AnimatedNumber } from '../components/common/AnimatedNumber'
import { FoodLossChart } from '../components/charts/FoodLossChart'
import { useCardStagger } from '../hooks/useDashboardMotion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { useFoodLossAnalytics } from '../api/hooks/useAnalytics'
import { useIncidents } from '../hooks/useIncidents'
import { useTrucks } from '../hooks/useTrucks'
import { SearchIcon } from '../components/icons'
import { useInventory } from '../api/hooks/useInventory'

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
  const { data: allHistory = [], isError: historyError, isPending: historyLoading } = useIncidents()
  const { data: trucks = [] } = useTrucks()
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL')
  const [invSearch, setInvSearch] = useState('')

  const { data: stock = [], isError: stockError } = useInventory()
  const inventory = stock.map(b => ({
    batchId: b.batchId, product: b.product, location: b.locationId, qty: b.quantityKg,
    truckId: b.truckId, risk: trucks.find(t => t.id === b.truckId)?.riskLevel ?? '—',
    rec: b.recommendation,
  }))
  if (foodLoss?.recoveredInventoryKg) inventory.push({
    batchId: 'DEMO-REC', product: 'Recovered demo stock', location: 'WH01',
    qty: foodLoss.recoveredInventoryKg, truckId: undefined, risk: '—', rec: 'HOLD',
  })
  const filteredHistory = historyFilter === 'ALL' ? allHistory : allHistory.filter(i => i.severity === historyFilter)
  const filteredInv = inventory.filter(b =>
    !invSearch || [b.product, b.batchId, b.location].some(v => v.toLowerCase().includes(invSearch.toLowerCase()))
  )

  const totalSavedKg = Math.round(foodLoss?.savedKg ?? 0)
  const lossPrevented = Math.round(foodLoss?.estimatedFinancialLossPrevented ?? 0)
  const co2e = Math.round(foodLoss?.co2AvoidedKg ?? 0)
  const totalInvKg = inventory.reduce((s, b) => s + b.qty, 0)
  const atRisk = new Set([...(foodLoss?.activeRiskIds ?? []), ...trucks.filter(t => t.riskLevel === 'HIGH' || t.riskLevel === 'CRITICAL').map(t => t.id)]).size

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
        <div className="impact-metrics" ref={cards} style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8 }}>
          <KpiCard label="Food saved"       value={totalSavedKg} unit="kg"  valueColor="var(--color-risk-low)"  sub={foodLoss?.activeRiskIds ? "Demo ledger" : "cumulative"} />
          <KpiCard label="Loss prevented"   value={lossPrevented} unit="QAR"      valueColor="var(--color-risk-low)"  sub="financial" />
          <KpiCard label="CO₂e avoided"     value={co2e}          unit="kg"  sub="~2.5× food saved" />
          <KpiCard label="Total inventory"  value={totalInvKg}     unit="kg"  sub={`${inventory.length} batches`} />
          <KpiCard label="At risk now"      value={atRisk}                          valueColor={atRisk > 0 ? 'var(--color-risk-high)' : undefined} sub={atRisk > 0 ? 'vehicles' : 'All clear'} />
        </div>

        <FoodLossChart />

        {/* Two-column: Inventory | History */}
        <div className="impact-tables" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,0.85fr)', gap: 10, minHeight: 245, flex: 1 }}>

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
                {stockError ? 'Inventory unavailable' : 'Inventory API'}
              </span>
            </div>
          </div>

          {/* History */}
          <div id="incident-history" style={panelStyle}>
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
                  {historyError ? 'Incident history unavailable' : historyLoading ? 'Loading incident history…' : 'No incidents in this filter'}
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

      </div>
    </div>
  )
}
