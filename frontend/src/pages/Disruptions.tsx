import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import Button from '../design/Button'
import ProvenanceBadge from '../design/ProvenanceBadge'
import { PageHeader } from '../components/layout/PageHeader'
import {
  useApprove,
  useDisruptions,
  useIngestDisruption,
  useSimulate,
  type DisruptionEvent,
  type DisruptionStatus,
  type ResponseOption,
} from '../api/hooks/useDisruptions'

// ── Status helpers ────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<DisruptionStatus, string> = {
  DETECTED: 'Detected',
  SIMULATING: 'Simulating…',
  PENDING_REVIEW: 'Pending Review',
  APPROVED: 'Approved',
  EXECUTING: 'Executing',
  VERIFYING: 'Verifying',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
}

const STATUS_COLOR: Record<DisruptionStatus, string> = {
  DETECTED: 'bg-[#EBF2FF] text-[#0B5FFF] border-[#0B5FFF]/30',
  SIMULATING: 'bg-[#F3EFFF] text-[#7C3AED] border-[#7C3AED]/30',
  PENDING_REVIEW: 'bg-[#FEF3C7] text-[#D97706] border-[#D97706]/30',
  APPROVED: 'bg-[#CCFBF1] text-[#0D9488] border-[#0D9488]/30',
  EXECUTING: 'bg-[#CCFBF1] text-[#0D9488] border-[#0D9488]/30',
  VERIFYING: 'bg-[#CCFBF1] text-[#0D9488] border-[#0D9488]/30',
  RESOLVED: 'bg-[#EEF1F6] text-[#334155] border-[#D5DCE6]',
  REJECTED: 'bg-[#FEE2E2] text-[#DC2626] border-[#DC2626]/30',
}

function severityColor(sev: number) {
  if (sev >= 80) return { bg: '#FEE2E2', text: '#DC2626', label: 'CRITICAL' }
  if (sev >= 60) return { bg: '#FFEDD5', text: '#EA580C', label: 'HIGH' }
  if (sev >= 40) return { bg: '#FEF3C7', text: '#D97706', label: 'MEDIUM' }
  return { bg: '#CCFBF1', text: '#0D9488', label: 'LOW' }
}

const WORKFLOW_STAGES: DisruptionStatus[] = [
  'DETECTED', 'SIMULATING', 'PENDING_REVIEW', 'EXECUTING', 'VERIFYING', 'RESOLVED',
]

function WorkflowStepper({ status }: { status: DisruptionStatus }) {
  const current = WORKFLOW_STAGES.indexOf(status)
  const isRejected = status === 'REJECTED'
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 flex-wrap">
      {WORKFLOW_STAGES.map((stage, i) => {
        const done = i < current
        const active = i === current && !isRejected
        return (
          <div key={stage} className="flex items-center gap-1 shrink-0">
            <div className={[
              'h-1.5 w-1.5 rounded-full',
              done ? 'bg-[#0D9488]' : active ? 'bg-[#0B5FFF]' : 'bg-[#D5DCE6]',
            ].join(' ')} />
            <span className={[
              'font-mono text-[9px] uppercase tracking-widest',
              done ? 'text-[#0D9488]' : active ? 'text-[#0B5FFF] font-semibold' : 'text-[#94A3B8]',
            ].join(' ')}>
              {STATUS_LABEL[stage]}
            </span>
            {i < WORKFLOW_STAGES.length - 1 && (
              <span className="mx-0.5 text-[8px] text-[#D5DCE6]">›</span>
            )}
          </div>
        )
      })}
      {isRejected && (
        <div className="flex items-center gap-1 ml-2">
          <div className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#DC2626] font-semibold">
            Rejected
          </span>
        </div>
      )}
    </div>
  )
}

// ── Disruption Alert Card ─────────────────────────────────────────────────────

function DisruptionAlertCard({
  event,
  selected,
  onClick,
}: {
  event: DisruptionEvent
  selected: boolean
  onClick: () => void
}) {
  const sev = severityColor(event.severity)
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'w-full text-left rounded-lg border p-3 transition-all cursor-pointer',
        selected
          ? 'border-[#0B5FFF] bg-[#EBF2FF] shadow-sm'
          : 'border-[#D5DCE6] bg-white hover:border-[#94A3B8] hover:shadow-sm',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-widest font-mono"
          style={{ backgroundColor: sev.bg, color: sev.text }}
        >
          {sev.label}
        </span>
        <span className={[
          'rounded border px-1.5 py-0.5 text-[9px] font-medium font-mono',
          STATUS_COLOR[event.status],
        ].join(' ')}>
          {STATUS_LABEL[event.status]}
        </span>
      </div>
      <p className="text-[13px] font-semibold text-[#0F172A] leading-snug mb-1 line-clamp-2">
        {event.title}
      </p>
      <p className="text-[11px] text-[#334155] mb-2">{event.region} · {event.eventType.replace(/_/g, ' ')}</p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <span className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest">P50</span>
          <span className="text-[11px] font-mono font-semibold text-[#7C3AED]">{event.p50DelayHours}h</span>
          <ProvenanceBadge kind="predicted" compact />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest">P90</span>
          <span className="text-[11px] font-mono font-semibold text-[#7C3AED]">{event.p90DelayHours}h</span>
        </div>
        <div className="ml-auto">
          <span className="text-[9px] font-mono text-[#64748B]">
            {Math.round(event.confidence * 100)}% conf.
          </span>
        </div>
      </div>
    </button>
  )
}

// ── Response Option Card ──────────────────────────────────────────────────────

const ACTION_LABEL: Record<string, string> = {
  CONTINUE: 'Continue',
  REROUTE: 'Reroute',
  PRIORITY_DELIVERY: 'Priority Delivery',
  RELEASE_RESERVE: 'Release Reserve',
  LOCAL_RAMP_UP: 'Local Ramp-Up',
  DISPOSE: 'Dispose',
}
const ACTION_ICON: Record<string, string> = {
  CONTINUE: '→',
  REROUTE: '⤴',
  PRIORITY_DELIVERY: '⚡',
  RELEASE_RESERVE: '🏭',
  LOCAL_RAMP_UP: '🌱',
  DISPOSE: '⛔',
}

function OptionCard({
  option,
  selected,
  onSelect,
  disabled,
}: {
  option: ResponseOption
  selected: boolean
  onSelect: () => void
  disabled: boolean
}) {
  return (
    <button
      type="button"
      onClick={disabled || !option.feasible ? undefined : onSelect}
      disabled={disabled || !option.feasible}
      className={[
        'w-full text-left rounded-lg border p-3 transition-all',
        !option.feasible
          ? 'opacity-40 cursor-not-allowed border-[#D5DCE6] bg-[#F6F7F9]'
          : selected
            ? 'border-[#0B5FFF] bg-[#EBF2FF] shadow-sm'
            : 'border-[#D5DCE6] bg-white hover:border-[#0B5FFF]/50 cursor-pointer',
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2">
          <span className="text-sm">{ACTION_ICON[option.action_verb] ?? '·'}</span>
          <span className="text-[12px] font-semibold text-[#0F172A]">
            {ACTION_LABEL[option.action_verb] ?? option.action_verb}
          </span>
          {!option.feasible && (
            <span className="text-[9px] font-mono text-[#94A3B8] uppercase">Not Feasible</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {option.qa_signoff_required && option.feasible && (
            <span className="rounded border border-[#EA580C]/40 bg-[#FFEDD5] px-1.5 py-0.5 text-[9px] font-mono text-[#EA580C]">
              QA
            </span>
          )}
          {selected && <span className="text-[#0B5FFF]">●</span>}
        </div>
      </div>
      {option.feasible && (
        <div className="flex items-center gap-4 mt-1">
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-[#64748B] font-mono">Saved</span>
            <span className="text-[11px] font-mono font-semibold text-[#0D9488]">
              {option.food_saved_kg > 0 ? `${option.food_saved_kg.toLocaleString()} kg` : '—'}
            </span>
            <ProvenanceBadge kind="recommended" compact />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-[#64748B] font-mono">Cost</span>
            <span className="text-[11px] font-mono font-semibold text-[#334155]">
              {option.cost_qar > 0 ? `${option.cost_qar.toLocaleString()} QAR` : 'Free'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-[#64748B] font-mono">ETA</span>
            <span className="text-[11px] font-mono font-semibold text-[#334155]">{option.eta_hours}h</span>
          </div>
        </div>
      )}
    </button>
  )
}

// ── HITL Approval Drawer ──────────────────────────────────────────────────────

function HITLApprovalDrawer({ event }: { event: DisruptionEvent }) {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const [rationale, setRationale] = useState('')
  const [qaInspector, setQaInspector] = useState('')
  const simulate = useSimulate()
  const approve = useApprove()

  const result = event.simulationResult
  const options = result?.options ?? []
  const selectedOption = options.find(o => o.option_id === selectedOptionId) ?? null
  const qaRequired = selectedOption?.qa_signoff_required ?? false
  const isReadOnly = ['EXECUTING', 'VERIFYING', 'RESOLVED', 'REJECTED'].includes(event.status)

  const sev = severityColor(event.severity)

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white border-l-2 border-[#0B5FFF]/30">
      {/* Header */}
      <div className="flex-shrink-0 px-5 pt-4 pb-3 border-b border-[#D5DCE6]">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-widest font-mono"
            style={{ backgroundColor: sev.bg, color: sev.text }}
          >
            {sev.label}
          </span>
          <span className="text-[9px] text-[#64748B] font-mono">Severity {event.severity}/100</span>
        </div>
        <h2 className="text-[15px] font-bold text-[#0F172A] leading-snug mb-2">{event.title}</h2>
        <WorkflowStepper status={event.status} />
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Evidence */}
        <div className="px-5 py-4 border-b border-[#EEF1F6]">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] mb-2">Evidence</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px]">
            <span className="text-[#64748B]">Region</span>
            <span className="font-medium text-[#0F172A]">{event.region}</span>
            <span className="text-[#64748B]">Type</span>
            <span className="font-medium text-[#0F172A]">{event.eventType.replace(/_/g, ' ')}</span>
            <span className="text-[#64748B]">Confidence</span>
            <div className="flex items-center gap-1">
              <span className="font-mono font-semibold text-[#0F172A]">
                {Math.round(event.confidence * 100)}%
              </span>
              <ProvenanceBadge kind="predicted" compact />
            </div>
            <span className="text-[#64748B]">Ambient</span>
            <div className="flex items-center gap-1">
              <span className="font-mono font-semibold text-[#EA580C]">{event.ambientTempC}°C</span>
              <ProvenanceBadge kind="measured" compact />
            </div>
          </div>
          {event.sourceUrl && (
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block text-[11px] text-[#0B5FFF] underline underline-offset-2 truncate"
            >
              {event.sourceUrl}
            </a>
          )}
        </div>

        {/* Uncertainty band */}
        <div className="px-5 py-4 border-b border-[#EEF1F6]">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] mb-2">
            Delay Uncertainty Band
          </p>
          <div className="flex items-start gap-6 flex-wrap">
            <div>
              <p className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest">P50 Delay</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[20px] font-mono font-bold text-[#7C3AED]">{event.p50DelayHours}h</span>
                <ProvenanceBadge kind="predicted" />
              </div>
            </div>
            <div>
              <p className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest">P90 Delay</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[20px] font-mono font-bold text-[#7C3AED]">{event.p90DelayHours}h</span>
                <ProvenanceBadge kind="predicted" />
              </div>
            </div>
            {result?.daysOfCover != null && (
              <div>
                <p className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest">Days of Cover</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[20px] font-mono font-bold text-[#0D9488]">{result.daysOfCover}</span>
                  <ProvenanceBadge kind="calculated" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Response options */}
        <div className="px-5 py-4 border-b border-[#EEF1F6]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B]">
              Response Options
            </p>
            {options.length > 0 && (
              <span className="text-[9px] font-mono text-[#64748B]">
                {options.filter(o => o.feasible).length} feasible · ranked by food saved
              </span>
            )}
          </div>

          {event.status === 'DETECTED' && (
            <Button
              onClick={() => simulate.mutate(event.eventId)}
              disabled={simulate.isPending}
              className="w-full mb-3"
            >
              {simulate.isPending ? 'Simulating…' : '▶ Run Simulation'}
            </Button>
          )}

          {event.status === 'SIMULATING' && (
            <div className="flex items-center gap-2 py-6 justify-center">
              <div className="h-4 w-4 rounded-full border-2 border-[#0B5FFF] border-t-transparent animate-spin" />
              <span className="text-[12px] text-[#334155]">Running P50/P90 simulation…</span>
            </div>
          )}

          {options.length > 0 && (
            <div className="flex flex-col gap-2">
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
        {selectedOption != null && selectedOption.food_saved_kg > 0 && (
          <div className="px-5 py-4 border-b border-[#EEF1F6] bg-[#F6F7F9]">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] mb-3">
              Expected Outcome
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Food Saved', value: `${selectedOption.food_saved_kg.toLocaleString()} kg`, color: '#0D9488' },
                { label: 'DoC Gained', value: `+${selectedOption.days_of_cover_gained}d`, color: '#0369A1' },
                { label: 'Cost (QAR)', value: selectedOption.cost_qar.toLocaleString(), color: '#334155' },
              ].map(item => (
                <div key={item.label} className="rounded-lg bg-white border border-[#D5DCE6] p-2.5">
                  <p className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest mb-1">
                    {item.label}
                  </p>
                  <p className="text-[15px] font-mono font-bold" style={{ color: item.color }}>
                    {item.value}
                  </p>
                  <ProvenanceBadge kind="recommended" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Approval form */}
        {!isReadOnly && options.length > 0 && (
          <div className="px-5 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#64748B] mb-3">
              Operator Decision
            </p>

            {qaRequired && (
              <div className="mb-3 rounded-lg border border-[#EA580C]/40 bg-[#FFEDD5] px-3 py-2.5">
                <p className="text-[11px] text-[#EA580C] font-semibold mb-1.5">
                  ⚠ Physical QA inspection required before execution
                </p>
                <input
                  type="text"
                  placeholder="QA inspector name or badge ID"
                  value={qaInspector}
                  onChange={e => setQaInspector(e.target.value)}
                  className="w-full rounded border border-[#EA580C]/30 bg-white px-2 py-1 text-[12px] text-[#0F172A] outline-none focus:border-[#EA580C]"
                />
              </div>
            )}

            <textarea
              rows={2}
              placeholder="Add rationale (optional)…"
              value={rationale}
              onChange={e => setRationale(e.target.value)}
              className="mb-3 w-full resize-none rounded-lg border border-[#D5DCE6] bg-[#F6F7F9] px-3 py-2 text-[12px] text-[#0F172A] placeholder-[#94A3B8] outline-none focus:border-[#0B5FFF] focus:bg-white transition-colors"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!selectedOption) return
                  approve.mutate({
                    event_id: event.eventId,
                    option_id: selectedOption.option_id,
                    action_verb: selectedOption.action_verb,
                    decision: 'APPROVED',
                    rationale: rationale || undefined,
                    qa_inspected_by: qaRequired ? (qaInspector || 'QA-Officer-1') : undefined,
                  })
                }}
                disabled={!selectedOption || approve.isPending || (qaRequired && !qaInspector)}
                className="flex-1 rounded-md bg-[#0D9488] px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {approve.isPending ? 'Recording…' : '✓ Approve'}
              </button>
              <button
                type="button"
                onClick={() => {
                  approve.mutate({
                    event_id: event.eventId,
                    option_id: selectedOption?.option_id,
                    action_verb: selectedOption?.action_verb ?? 'NONE',
                    decision: 'REJECTED',
                    rationale: rationale || undefined,
                  })
                }}
                disabled={approve.isPending}
                className="flex-1 rounded-md bg-[#DC2626] px-4 py-2.5 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-colors"
              >
                ✗ Reject
              </button>
            </div>

            {approve.isSuccess && (
              <p className="mt-2 text-center text-[11px] text-[#0D9488] font-medium">
                Decision recorded ·{' '}
                <span className="font-mono text-[9px] text-[#64748B] uppercase tracking-widest">
                  SIMULATED EXECUTION
                </span>
              </p>
            )}
          </div>
        )}

        {/* Completed state */}
        {isReadOnly && (
          <div className="px-5 py-8 text-center">
            <div className="text-3xl mb-2">
              {event.status === 'REJECTED' ? '✗' : '✓'}
            </div>
            <p className="text-[13px] font-semibold text-[#0F172A]">
              {event.status === 'REJECTED' ? 'Response Rejected' : `Status: ${STATUS_LABEL[event.status]}`}
            </p>
            {event.status !== 'REJECTED' && (
              <p className="mt-1 text-[9px] font-mono text-[#64748B] uppercase tracking-widest">
                SIMULATED EXECUTION — not a real operation
              </p>
            )}
          </div>
        )}

        {/* OpenDecider read */}
        {result?.openDecider != null && (
          <div className="mx-5 mb-4 rounded-lg border border-[#EEF1F6] bg-[#F6F7F9] p-3">
            <p className="text-[9px] font-mono font-semibold text-[#64748B] uppercase tracking-widest mb-2">
              OpenDecider System-1 Read
            </p>
            <div className="flex flex-wrap gap-3 text-[11px]">
              {result.openDecider.recommendedAction && (
                <span>
                  <span className="text-[#64748B]">Action: </span>
                  <span className="font-semibold text-[#0F172A]">{result.openDecider.recommendedAction}</span>
                </span>
              )}
              {result.openDecider.actionConfidence != null && (
                <span>
                  <span className="text-[#64748B]">Conf: </span>
                  <span className="font-semibold text-[#0F172A]">
                    {Math.round(result.openDecider.actionConfidence * 100)}%
                  </span>
                </span>
              )}
              {result.openDecider.needsHumanReview && (
                <span className="text-[#D97706] font-semibold">Human review recommended</span>
              )}
            </div>
            <ProvenanceBadge kind="predicted" className="mt-2" />
          </div>
        )}
      </div>
    </div>
  )
}

// ── Ingest Modal ──────────────────────────────────────────────────────────────

function IngestModal({ onClose }: { onClose: () => void }) {
  const ingest = useIngestDisruption()
  const [form, setForm] = useState({
    title: '',
    event_type: 'port_congestion',
    region: 'Qatar',
    severity_0_100: 60,
    confidence_0_1: 0.75,
    p50_delay_hours: 12,
    p90_delay_hours: 24,
    affected_node_id: 'hamad_port',
    source_url: '',
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="bg-white rounded-xl border border-[#D5DCE6] shadow-lg p-6 w-full max-w-md mx-4"
      >
        <h2 className="text-[15px] font-bold text-[#0F172A] mb-4">Ingest Disruption Alert</h2>
        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Event title *"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            className="rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest block mb-1">
                Severity (0–100)
              </label>
              <input
                type="number" min={0} max={100}
                value={form.severity_0_100}
                onChange={e => setForm(f => ({ ...f, severity_0_100: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest block mb-1">
                P50 Delay (h)
              </label>
              <input
                type="number" min={0}
                value={form.p50_delay_hours}
                onChange={e => setForm(f => ({ ...f, p50_delay_hours: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest block mb-1">
                P90 Delay (h)
              </label>
              <input
                type="number" min={0}
                value={form.p90_delay_hours}
                onChange={e => setForm(f => ({ ...f, p90_delay_hours: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono text-[#64748B] uppercase tracking-widest block mb-1">
                Confidence (0–1)
              </label>
              <input
                type="number" min={0} max={1} step={0.01}
                value={form.confidence_0_1}
                onChange={e => setForm(f => ({ ...f, confidence_0_1: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
              />
            </div>
          </div>
          <input
            type="url"
            placeholder="Source URL (optional)"
            value={form.source_url}
            onChange={e => setForm(f => ({ ...f, source_url: e.target.value }))}
            className="rounded-lg border border-[#D5DCE6] px-3 py-2 text-[13px] text-[#0F172A] outline-none focus:border-[#0B5FFF]"
          />
          <div className="flex gap-2 mt-1">
            <button
              type="button"
              disabled={!form.title || ingest.isPending}
              onClick={() => {
                if (!form.title) return
                ingest.mutate(
                  { ...form, source_url: form.source_url || undefined },
                  { onSuccess: () => onClose() },
                )
              }}
              className="flex-1 rounded-md bg-[#0B5FFF] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0046CC] disabled:opacity-50 transition-colors"
            >
              {ingest.isPending ? 'Ingesting…' : 'Ingest Alert'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-[#D5DCE6] bg-white px-4 py-2 text-[12px] font-semibold text-[#334155] hover:bg-[#EEF1F6] transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function Disruptions() {
  const { data, isLoading, isError } = useDisruptions()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showIngest, setShowIngest] = useState(false)

  const disruptions = data?.disruptions ?? []
  const selectedEvent = disruptions.find(e => e.eventId === selectedId) ?? null

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#F6F7F9]">
      <PageHeader title="Supply Shock Response">
        <button
          type="button"
          onClick={() => setShowIngest(true)}
          className="rounded-md border border-[#0B5FFF] bg-[#0B5FFF] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-[#0046CC] transition-colors"
        >
          + Ingest Alert
        </button>
      </PageHeader>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: alert list */}
        <div className="w-80 flex-shrink-0 overflow-y-auto border-r border-[#D5DCE6] bg-[#F6F7F9] p-3">
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="h-5 w-5 rounded-full border-2 border-[#0B5FFF] border-t-transparent animate-spin" />
            </div>
          )}
          {isError && (
            <p className="text-[12px] text-[#DC2626] text-center py-8">
              Could not load disruptions — is the backend running?
            </p>
          )}
          {!isLoading && !isError && disruptions.length === 0 && (
            <div className="text-center py-12 px-4">
              <p className="text-[13px] font-semibold text-[#334155] mb-1">No active disruptions</p>
              <p className="text-[11px] text-[#64748B]">
                Click "+ Ingest Alert" to inject a demo disruption event
              </p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            {disruptions.map(event => (
              <DisruptionAlertCard
                key={event.eventId}
                event={event}
                selected={selectedId === event.eventId}
                onClick={() => setSelectedId(selectedId === event.eventId ? null : event.eventId)}
              />
            ))}
          </div>
          {disruptions.length > 0 && (
            <p className="mt-3 text-center text-[9px] font-mono text-[#94A3B8] uppercase tracking-widest">
              {data?.count ?? disruptions.length} event{disruptions.length !== 1 ? 's' : ''} · provenance SYNTHETIC
            </p>
          )}
        </div>

        {/* Right: HITL drawer */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {selectedEvent != null ? (
              <motion.div
                key={selectedEvent.eventId}
                initial={{ x: 32, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 32, opacity: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="h-full"
              >
                <HITLApprovalDrawer event={selectedEvent} />
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full flex-col items-center justify-center gap-3 text-[#94A3B8]"
              >
                <span className="text-5xl">⚡</span>
                <p className="text-[14px] font-semibold text-[#334155]">
                  Select a disruption to review
                </p>
                <p className="text-[12px] text-center max-w-xs">
                  Click an alert card on the left to open the human-in-the-loop approval flow
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Ingest modal */}
      <AnimatePresence>
        {showIngest && <IngestModal onClose={() => setShowIngest(false)} />}
      </AnimatePresence>
    </div>
  )
}
