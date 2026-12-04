import { AnimatedNumber } from '../components/common/AnimatedNumber'
import { useCardStagger, useReduceMotion } from '../hooks/useDashboardMotion'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import ProvenanceBadge from '../design/ProvenanceBadge'
import { PageHeader } from '../components/layout/PageHeader'
import { CheckIcon, CloseIcon } from '../components/icons'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import {
  useApprove,
  useDisruptions,
  useIngestDisruption,
  useSimulate,
  type DisruptionEvent,
  type DisruptionStatus,
  type ResponseOption,
} from '../api/hooks/useDisruptions'

// ── Status ────────────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<DisruptionStatus, string> = {
  DETECTED: 'Detected', SIMULATING: 'Simulating', PENDING_REVIEW: 'Pending review',
  APPROVED: 'Approved', EXECUTING: 'Executing', VERIFYING: 'Verifying',
  RESOLVED: 'Resolved', REJECTED: 'Rejected',
}

function statusColor(s: DisruptionStatus): string {
  switch (s) {
    case 'DETECTED': return 'var(--color-primary)'
    case 'SIMULATING': case 'PENDING_REVIEW': return 'var(--color-risk-medium)'
    case 'APPROVED': case 'EXECUTING': case 'VERIFYING': return 'var(--color-risk-low)'
    case 'REJECTED': return 'var(--color-risk-critical)'
    default: return 'var(--color-text-secondary)'
  }
}

function severityLabel(sev: number): { label: string; color: string } {
  if (sev >= 80) return { label: 'Critical', color: 'var(--color-risk-critical)' }
  if (sev >= 60) return { label: 'High',     color: 'var(--color-risk-high)' }
  if (sev >= 40) return { label: 'Medium',   color: 'var(--color-risk-medium)' }
  return          { label: 'Low',       color: 'var(--color-risk-low)' }
}

const STAGES: DisruptionStatus[] = ['DETECTED', 'SIMULATING', 'PENDING_REVIEW', 'EXECUTING', 'VERIFYING', 'RESOLVED']

function WorkflowStepper({ status }: { status: DisruptionStatus }) {
  const idx = STAGES.indexOf(status)
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      {STAGES.map((stage, i) => {
        const done   = i < idx
        const active = i === idx && status !== 'REJECTED'
        const col = done ? 'var(--color-risk-low)' : active ? 'var(--color-primary)' : 'var(--color-border)'
        return (
          <div key={stage} style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: col, display: 'inline-block' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: active ? 'var(--color-primary)' : col, fontWeight: active ? 600 : 400 }}>
              {STATUS_LABEL[stage]}
            </span>
            {i < STAGES.length - 1 && <span style={{ color: 'var(--color-border)', fontSize: 9 }}>›</span>}
          </div>
        )
      })}
      {status === 'REJECTED' && (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-risk-critical)', fontWeight: 600, marginLeft: 4 }}>
          Rejected
        </span>
      )}
    </div>
  )
}

// ── Disruption card ───────────────────────────────────────────────────────────

function DisruptionCard({ event, selected, onClick }: {
  event: DisruptionEvent; selected: boolean; onClick: () => void
}) {
  const sev = severityLabel(event.severity)
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%', textAlign: 'left',
        borderRadius: 6,
        border: `1px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
        background: selected ? 'var(--color-primary-soft)' : 'var(--color-surface)',
        padding: '11px 13px',
        cursor: 'pointer',
        transition: 'border-color 0.12s, background 0.12s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        {/* Severity */}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, color: sev.color }}>
          {sev.label}
        </span>
        {/* Status */}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: statusColor(event.status) }}>
          {STATUS_LABEL[event.status]}
        </span>
      </div>

      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', margin: '0 0 3px', lineHeight: 1.3 }}>
        {event.title}
      </p>
      <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', margin: '0 0 8px' }}>
        {event.region} · {event.eventType.replace(/_/g, ' ')}
      </p>

      <div style={{ display: 'flex', gap: 12 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
          <span style={{ color: 'var(--color-text-secondary)' }}>P50 </span>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}><AnimatedNumber value={event.p50DelayHours} decimals={2} />h</span>
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
          <span style={{ color: 'var(--color-text-secondary)' }}>P90 </span>
          <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}><AnimatedNumber value={event.p90DelayHours} decimals={2} />h</span>
        </span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>
          {Math.round(event.confidence * 100)}% conf.
        </span>
      </div>
    </button>
  )
}

// ── Option card ───────────────────────────────────────────────────────────────

const ACTION_LABEL: Record<string, string> = {
  CONTINUE: 'Continue', REROUTE: 'Reroute', PRIORITY_DELIVERY: 'Priority Delivery',
  RELEASE_RESERVE: 'Release Reserve', LOCAL_RAMP_UP: 'Local Ramp-Up', DISPOSE: 'Dispose',
}

function OptionCard({ option, selected, onSelect, disabled }: {
  option: ResponseOption; selected: boolean; onSelect: () => void; disabled: boolean
}) {
  const off = disabled || !option.feasible
  return (
    <button
      type="button"
      onClick={off ? undefined : onSelect}
      disabled={off}
      style={{
        width: '100%', textAlign: 'left',
        borderRadius: 6, padding: '10px 12px',
        border: `1px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
        background: selected ? 'var(--color-primary-soft)' : 'var(--color-surface)',
        cursor: off ? 'not-allowed' : 'pointer',
        opacity: !option.feasible ? 0.4 : 1,
        transition: 'border-color 0.12s',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: option.feasible ? 6 : 0 }}>
        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)' }}>
          {ACTION_LABEL[option.action_verb] ?? option.action_verb}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {option.qa_signoff_required && option.feasible && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 600, color: 'var(--color-risk-high)', background: 'var(--color-elevated)', padding: '2px 6px', borderRadius: 3 }}>
              QA
            </span>
          )}
          {!option.feasible && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--color-text-secondary)' }}>Not feasible</span>
          )}
          {selected && <span style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>●</span>}
        </div>
      </div>
      {option.feasible && (
        <div style={{ display: 'flex', gap: 16 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>Saved </span>
            <span style={{ fontWeight: 600, color: 'var(--color-risk-low)' }}>
              {option.food_saved_kg > 0 ? `${option.food_saved_kg.toLocaleString()} kg` : '—'}
            </span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>Cost </span>
            <span style={{ fontWeight: 600 }}>{option.cost_qar > 0 ? `${option.cost_qar.toLocaleString()} QAR` : 'Free'}</span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>ETA </span>
            <span style={{ fontWeight: 600 }}>{option.eta_hours}h</span>
          </span>
          <div style={{ marginLeft: 'auto' }}>
            <ProvenanceBadge kind="recommended" compact />
          </div>
        </div>
      )}
    </button>
  )
}

// ── HITL drawer ───────────────────────────────────────────────────────────────

function HITLDrawer({ event }: { event: DisruptionEvent }) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [rationale, setRationale] = useState('')
  const [qaInspector, setQaInspector] = useState('')
  const simulate = useSimulate()
  const approve  = useApprove()

  const result     = event.simulationResult
  const options    = result?.options ?? []
  const selected   = options.find(o => o.option_id === selectedOptionId) ?? null
  const qaRequired = selected?.qa_signoff_required ?? false
  const isReadOnly = ['EXECUTING', 'VERIFYING', 'RESOLVED', 'REJECTED'].includes(event.status)
  const sev        = severityLabel(event.severity)

  const sectionHead = (text: string) => (
    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', margin: '0 0 10px', fontWeight: 500 }}>
      {text}
    </p>
  )

  const divider = <div style={{ height: 1, background: 'var(--color-border)', margin: '0' }} />

  const inputStyle: React.CSSProperties = {
    width: '100%', borderRadius: 6, padding: '7px 10px',
    border: '1px solid var(--color-border)', background: 'var(--color-elevated)',
    color: 'var(--color-text-primary)', fontFamily: 'var(--font-sans)', fontSize: 12,
    outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.12s',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--color-surface)' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: sev.color }}>{sev.label}</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)' }}>·  {event.severity}/100</span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 10px', lineHeight: 1.3 }}>
          {event.title}
        </h2>
        <WorkflowStepper status={event.status} />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Evidence */}
        <div style={{ padding: '14px 20px' }}>
          {sectionHead('Evidence')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px' }}>
            {[
              { l: 'Region',     v: event.region },
              { l: 'Type',       v: event.eventType.replace(/_/g, ' ') },
              { l: 'Confidence', v: `${Math.round(event.confidence * 100)}%` },
              { l: 'Ambient',    v: `${event.ambientTempC}°C`, accent: 'var(--color-risk-high)' },
            ].map(({ l, v, accent }) => (
              <div key={l}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', marginBottom: 1 }}>{l}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500, color: accent ?? 'var(--color-text-primary)' }}>{v}</div>
              </div>
            ))}
          </div>
          {event.sourceUrl && (
            <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: 8, fontSize: 11, color: 'var(--color-primary)', wordBreak: 'break-all', fontFamily: 'var(--font-mono)' }}>
              {event.sourceUrl}
            </a>
          )}
        </div>
        {divider}

        {/* Delay bands */}
        <div style={{ padding: '14px 20px' }}>
          {sectionHead('Delay uncertainty band')}
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {[
              { lbl: 'P50 delay', val: event.p50DelayHours, unit: 'h' },
              { lbl: 'P90 delay', val: event.p90DelayHours, unit: 'h' },
              ...(result?.daysOfCover != null ? [{ lbl: 'Days of cover', val: result.daysOfCover, unit: 'd' }] : []),
            ].map(({ lbl, val, unit }) => (
              <div key={lbl}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', marginBottom: 3 }}>{lbl}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: 'var(--color-text-primary)' }}><AnimatedNumber value={val} decimals={2} />{unit}</span>
                  <ProvenanceBadge kind="predicted" />
                </div>
              </div>
            ))}
          </div>
        </div>
        {divider}

        {/* Options */}
        <div style={{ padding: '14px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            {sectionHead('Response options')}
            {options.length > 0 && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)', marginTop: -10 }}>
                {options.filter(o => o.feasible).length} feasible
              </span>
            )}
          </div>

          {event.status === 'DETECTED' && (
            <button
              onClick={() => simulate.mutate(event.eventId)}
              disabled={simulate.isPending}
              className="btn-primary"
              style={{ width: '100%', marginBottom: 10 }}
            >
              {simulate.isPending ? 'Simulating…' : 'Run Simulation'}
            </button>
          )}

          {event.status === 'SIMULATING' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '24px 0', justifyContent: 'center' }}>
              <LoadingSpinner size={28} />
              <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-text-secondary)' }}>Running P50/P90 simulation…</span>
            </div>
          )}

          {options.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {options.map(opt => (
                <OptionCard
                  key={opt.option_id}
                  option={opt}
                  selected={selectedOptionId === opt.option_id}
                  onSelect={() => setSelectedOptionId(opt.option_id)}
                  disabled={isReadOnly}
                />
              ))}
            </div>
          )}
        </div>

        {/* Expected outcome */}
        {selected?.food_saved_kg != null && selected.food_saved_kg > 0 && (
          <>
            {divider}
            <div style={{ padding: '14px 20px', background: 'var(--color-elevated)' }}>
              {sectionHead('Expected outcome')}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
                {[
                  { label: 'Food saved', value: <><AnimatedNumber value={selected.food_saved_kg} /> kg</>, color: 'var(--color-risk-low)' },
                  { label: 'DoC gained',  value: <>+<AnimatedNumber value={selected.days_of_cover_gained} decimals={2} />d</>,           color: 'var(--color-primary)' },
                  { label: 'Cost (QAR)',  value: selected.cost_qar.toLocaleString(),              color: 'var(--color-text-primary)' },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--color-surface)', borderRadius: 6, border: '1px solid var(--color-border)', padding: '9px 11px' }}>
                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', marginBottom: 3 }}>{item.label}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 15, fontWeight: 700, color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Approval */}
        {!isReadOnly && options.length > 0 && (
          <>
            {divider}
            <div style={{ padding: '14px 20px' }}>
              {sectionHead('Operator decision')}

              {qaRequired && (
                <div style={{ marginBottom: 10, padding: '10px 12px', borderRadius: 6, border: '1px solid var(--color-border)', background: 'var(--color-elevated)' }}>
                  <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-high)', margin: '0 0 7px' }}>
                    Physical QA inspection required
                  </p>
                  <input
                    type="text"
                    placeholder="Inspector name or badge ID"
                    value={qaInspector}
                    onChange={e => setQaInspector(e.target.value)}
                    style={inputStyle}
                    onFocus={e => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                  />
                </div>
              )}

              <textarea
                rows={2}
                placeholder="Add rationale (optional)…"
                value={rationale}
                onChange={e => setRationale(e.target.value)}
                style={{ ...inputStyle, resize: 'none', marginBottom: 10, display: 'block' }}
                onFocus={e => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
                onBlur={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
              />

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  disabled={!selected || approve.isPending || (qaRequired && !qaInspector)}
                  onClick={() => {
                    if (!selected) return
                    approve.mutate({ event_id: event.eventId, option_id: selected.option_id, action_verb: selected.action_verb, decision: 'APPROVED', rationale: rationale || undefined, qa_inspected_by: qaRequired ? (qaInspector || 'QA-Officer-1') : undefined })
                  }}
                  className="btn-primary"
                  style={{ flex: 1, background: 'var(--color-risk-low)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <CheckIcon size={14} />
                  {approve.isPending ? 'Recording…' : 'Approve'}
                </button>
                <button
                  type="button"
                  disabled={approve.isPending}
                  onClick={() => approve.mutate({ event_id: event.eventId, option_id: selected?.option_id, action_verb: selected?.action_verb ?? 'NONE', decision: 'REJECTED', rationale: rationale || undefined })}
                  className="btn-primary"
                  style={{ flex: 1, background: 'var(--color-risk-critical)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                >
                  <CloseIcon size={14} />
                  Reject
                </button>
              </div>

              {approve.isSuccess && (
                <p style={{ marginTop: 8, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-risk-low)' }}>
                  Decision recorded · SIMULATED EXECUTION
                </p>
              )}
            </div>
          </>
        )}

        {/* Completed */}
        {isReadOnly && (
          <div style={{ padding: '32px 20px', textAlign: 'center' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: '0 0 4px' }}>
              {event.status === 'REJECTED' ? 'Response rejected' : STATUS_LABEL[event.status]}
            </p>
            {event.status !== 'REJECTED' && (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--color-text-secondary)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Simulated execution — not a real operation
              </p>
            )}
          </div>
        )}

        {/* OpenDecider */}
        {result?.openDecider != null && (
          <>
            {divider}
            <div style={{ padding: '12px 20px' }}>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-text-secondary)', margin: '0 0 7px' }}>
                OpenDecider System-1 Read
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {result.openDecider.recommendedAction && (
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11 }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Action: </span>
                    <span style={{ fontWeight: 600 }}>{result.openDecider.recommendedAction}</span>
                  </span>
                )}
                {result.openDecider.actionConfidence != null && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    Conf: <span style={{ fontWeight: 600 }}>{Math.round(result.openDecider.actionConfidence * 100)}%</span>
                  </span>
                )}
                {result.openDecider.needsHumanReview && (
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600, color: 'var(--color-risk-medium)' }}>
                    Human review recommended
                  </span>
                )}
              </div>
              <div style={{ marginTop: 5 }}><ProvenanceBadge kind="predicted" /></div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── Ingest modal ──────────────────────────────────────────────────────────────

function IngestModal({ onClose }: { onClose: () => void }) {
  const ingest = useIngestDisruption()
  const [form, setForm] = useState({
    title: '', event_type: 'port_congestion', region: 'Qatar',
    severity_0_100: 60, confidence_0_1: 0.75,
    p50_delay_hours: 12, p90_delay_hours: 24,
    affected_node_id: 'hamad_port', source_url: '',
  })

  const inputStyle: React.CSSProperties = {
    width: '100%', borderRadius: 6, padding: '7px 10px', boxSizing: 'border-box',
    border: '1px solid var(--color-border)', background: 'var(--color-elevated)',
    color: 'var(--color-text-primary)', fontFamily: 'var(--font-sans)', fontSize: 13,
    outline: 'none', transition: 'border-color 0.12s',
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(8,51,68,0.5)' }}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        style={{ background: 'var(--color-surface)', borderRadius: 10, border: '1px solid var(--color-border)', padding: '22px', width: '100%', maxWidth: 420, margin: '0 16px' }}
      >
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 14px' }}>
          Ingest disruption alert
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            type="text" placeholder="Event title *" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            style={inputStyle}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            {[
              { lbl: 'Severity (0–100)', key: 'severity_0_100', type: 'number', min: 0, max: 100 },
              { lbl: 'P50 delay (h)',    key: 'p50_delay_hours', type: 'number', min: 0 },
              { lbl: 'P90 delay (h)',    key: 'p90_delay_hours', type: 'number', min: 0 },
              { lbl: 'Confidence',       key: 'confidence_0_1', type: 'number', min: 0, max: 1, step: 0.01 },
            ].map(({ lbl, key, ...rest }) => (
              <div key={key}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--color-text-secondary)', marginBottom: 3 }}>{lbl}</div>
                <input
                  {...rest}
                  value={(form as Record<string, unknown>)[key] as number}
                  onChange={e => setForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                  style={inputStyle}
                  onFocus={e => (e.currentTarget.style.borderColor = 'var(--color-primary)')}
                  onBlur={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                />
              </div>
            ))}
          </div>
          <input
            type="url" placeholder="Source URL (optional)" value={form.source_url}
            onChange={e => setForm(f => ({ ...f, source_url: e.target.value }))}
            style={inputStyle}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
            <button
              disabled={!form.title || ingest.isPending}
              onClick={() => { if (!form.title) return; ingest.mutate({ ...form, source_url: form.source_url || undefined }, { onSuccess: () => onClose() }) }}
              className="btn-primary"
              style={{ flex: 1 }}
            >
              {ingest.isPending ? 'Ingesting…' : 'Ingest alert'}
            </button>
            <button onClick={onClose} className="btn-ghost" style={{ flex: 1 }}>Cancel</button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export function Disruptions() {
  const { data, isLoading, isError } = useDisruptions()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showIngest, setShowIngest] = useState(false)

  const disruptions = data?.disruptions ?? []
  const reduced = useReduceMotion()
  const cards = useCardStagger(disruptions.map(event => event.eventId).join())
  const selectedEvent = disruptions.find(e => e.eventId === selectedId) ?? null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: 'var(--color-base)' }}>
      <PageHeader title="Supply Shock Response">
        <button onClick={() => setShowIngest(true)} className="btn-primary">
          + Ingest alert
        </button>
      </PageHeader>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Alert list */}
        <div style={{ width: 296, flexShrink: 0, overflowY: 'auto', borderRight: '1px solid var(--color-border)', background: 'var(--color-base)', padding: '10px 10px' }}>
          {isLoading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
              <LoadingSpinner size={32} />
            </div>
          )}
          {isError && (
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--color-risk-critical)', textAlign: 'center', padding: '32px 0' }}>
              Could not load disruptions — is the backend running?
            </p>
          )}
          {!isLoading && !isError && disruptions.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px 12px' }}>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', margin: '0 0 5px' }}>No active disruptions</p>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--color-text-secondary)', margin: 0 }}>Click "+ Ingest alert" to inject a demo event</p>
            </div>
          )}
          <div ref={cards} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {disruptions.map(event => (
              <DisruptionCard
                key={event.eventId}
                event={event}
                selected={selectedId === event.eventId}
                onClick={() => setSelectedId(selectedId === event.eventId ? null : event.eventId)}
              />
            ))}
          </div>
          {disruptions.length > 0 && (
            <p style={{ marginTop: 10, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-secondary)' }}>
              {data?.count ?? disruptions.length} event{disruptions.length !== 1 ? 's' : ''} · synthetic
            </p>
          )}
        </div>

        {/* Detail panel */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <AnimatePresence mode="wait">
            {selectedEvent ? (
              <motion.div
                key={selectedEvent.eventId}
                initial={reduced ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? { opacity: 1 } : { opacity: 0, x: 8 }}
                transition={reduced ? { duration: 0 } : { type: 'spring', duration: 0.18, bounce: 0.08 }}
                style={{ height: '100%' }}
              >
                <HITLDrawer event={selectedEvent} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                transition={{ duration: reduced ? 0 : 0.12 }}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ display: 'flex', height: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}
              >
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0 }}>
                  Select a disruption to review
                </p>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, textAlign: 'center', maxWidth: 280, margin: 0, color: 'var(--color-text-secondary)' }}>
                  Click an alert card to open the HITL approval flow
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showIngest && <IngestModal onClose={() => setShowIngest(false)} />}
      </AnimatePresence>
    </div>
  )
}
