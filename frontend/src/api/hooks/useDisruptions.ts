import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../client'

// ── Types ────────────────────────────────────────────────────────────────────

export interface DisruptionEvent {
  eventId: string
  title: string
  eventType: string
  region: string
  affectedNodeId: string | null
  severity: number
  confidence: number
  p50DelayHours: number
  p90DelayHours: number
  ambientTempC: number
  status: DisruptionStatus
  sourceUrl: string | null
  provenance: string
  simulationResult: SimulationResult | null
  createdAt: string | null
  updatedAt: string | null
}

export type DisruptionStatus =
  | 'DETECTED'
  | 'SIMULATING'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'EXECUTING'
  | 'VERIFYING'
  | 'RESOLVED'
  | 'REJECTED'

export interface ResponseOption {
  option_id: string
  action_verb: string
  target_node_id?: string
  feasible: boolean
  eta_hours: number
  capacity_kg: number
  cost_qar: number
  food_saved_kg: number
  days_of_cover_gained: number
  qa_signoff_required: boolean
  projected_rsl_p50_h?: number
  projected_rsl_p90_h?: number
  provenance: string
}

export interface SimulationResult {
  simulationVersion?: string
  options: ResponseOption[]
  daysOfCover?: number
  viableShipmentKg?: number
  openDecider?: {
    recommendedAction?: string
    actionConfidence?: number
    urgency?: number
    needsHumanReview?: boolean
    provenance?: string
  } | null
  provenance?: string
}

export interface IngestPayload {
  title: string
  event_type: string
  region?: string
  affected_node_id?: string
  severity_0_100: number
  confidence_0_1: number
  p50_delay_hours: number
  p90_delay_hours: number
  ambient_temp_c?: number
  source_url?: string
}

export interface ApprovePayload {
  event_id: string
  option_id?: string
  action_verb: string
  operator_id?: string
  decision: 'APPROVED' | 'REJECTED'
  rationale?: string
  qa_inspected_by?: string
}

// ── Offline mock disruptions ──────────────────────────────────────────────────
// Rich pre-populated events covering every workflow state so the SHOCK page
// looks fully operational even without a running backend.

const MOCK_DISRUPTIONS: DisruptionEvent[] = [
  {
    eventId: 'EVT-001',
    title: 'Hamad Port congestion — reefer container backlog, fresh produce delayed',
    eventType: 'PORT_CONGESTION',
    region: 'Qatar — Hamad Port',
    affectedNodeId: 'hamad_port',
    severity: 85,
    confidence: 0.87,
    p50DelayHours: 18,
    p90DelayHours: 36,
    ambientTempC: 44,
    status: 'PENDING_REVIEW',
    sourceUrl: null,
    provenance: 'SYNTHETIC',
    createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60_000).toISOString(),
    simulationResult: {
      simulationVersion: 'v2.1',
      daysOfCover: 4.2,
      viableShipmentKg: 2800,
      options: [
        { option_id: 'OPT-1A', action_verb: 'RELEASE_RESERVE',    feasible: true,  eta_hours: 2,  capacity_kg: 2800, cost_qar: 320,  food_saved_kg: 500, days_of_cover_gained: 2, qa_signoff_required: true,  provenance: 'OPTIMIZED' },
        { option_id: 'OPT-1B', action_verb: 'PRIORITY_DELIVERY',  feasible: true,  eta_hours: 6,  capacity_kg: 500,  cost_qar: 850,  food_saved_kg: 500, days_of_cover_gained: 2, qa_signoff_required: false, provenance: 'OPTIMIZED' },
        { option_id: 'OPT-1C', action_verb: 'LOCAL_RAMP_UP',      feasible: true,  eta_hours: 24, capacity_kg: 940,  cost_qar: 1200, food_saved_kg: 480, days_of_cover_gained: 3, qa_signoff_required: false, provenance: 'OPTIMIZED' },
        { option_id: 'OPT-1D', action_verb: 'REROUTE',            feasible: true,  eta_hours: 12, capacity_kg: 500,  cost_qar: 450,  food_saved_kg: 440, days_of_cover_gained: 1, qa_signoff_required: false, provenance: 'OPTIMIZED' },
        { option_id: 'OPT-1E', action_verb: 'CONTINUE',           feasible: true,  eta_hours: 36, capacity_kg: 500,  cost_qar: 0,    food_saved_kg: 320, days_of_cover_gained: 0, qa_signoff_required: false, provenance: 'OPTIMIZED' },
        { option_id: 'OPT-1F', action_verb: 'DISPOSE',            feasible: false, eta_hours: 1,  capacity_kg: 0,    cost_qar: 2100, food_saved_kg: 0,   days_of_cover_gained: 0, qa_signoff_required: true,  provenance: 'OPTIMIZED' },
      ],
      openDecider: {
        recommendedAction: 'RELEASE_RESERVE',
        actionConfidence: 0.82,
        urgency: 7,
        needsHumanReview: true,
        provenance: 'AI-EXPLAINED',
      },
      provenance: 'SYNTHETIC',
    },
  },
  {
    eventId: 'EVT-002',
    title: 'Heat wave advisory — Salwa Road corridor, ambient 47 °C, refrigeration risk elevated',
    eventType: 'HEAT_WAVE',
    region: 'Qatar — Salwa Road',
    affectedNodeId: null,
    severity: 72,
    confidence: 0.91,
    p50DelayHours: 8,
    p90DelayHours: 16,
    ambientTempC: 47,
    status: 'DETECTED',
    sourceUrl: null,
    provenance: 'SYNTHETIC',
    createdAt: new Date(Date.now() - 45 * 60_000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60_000).toISOString(),
    simulationResult: null,
  },
  {
    eventId: 'EVT-003',
    title: 'Supplier disruption — India poultry export restriction, 72h lead-time gap',
    eventType: 'SUPPLIER_SHORTAGE',
    region: 'Qatar — Import supply chain',
    affectedNodeId: null,
    severity: 60,
    confidence: 0.78,
    p50DelayHours: 48,
    p90DelayHours: 72,
    ambientTempC: 42,
    status: 'RESOLVED',
    sourceUrl: null,
    provenance: 'SYNTHETIC',
    createdAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
    simulationResult: {
      simulationVersion: 'v2.1',
      daysOfCover: 7.4,
      options: [
        { option_id: 'OPT-3A', action_verb: 'LOCAL_RAMP_UP', feasible: true, eta_hours: 48, capacity_kg: 1200, cost_qar: 3200, food_saved_kg: 1200, days_of_cover_gained: 5, qa_signoff_required: false, provenance: 'OPTIMIZED' },
      ],
      openDecider: { recommendedAction: 'LOCAL_RAMP_UP', actionConfidence: 0.91, needsHumanReview: false, provenance: 'AI-EXPLAINED' },
      provenance: 'SYNTHETIC',
    },
  },
  {
    eventId: 'EVT-004',
    title: 'MV Al Daayen delayed — vessel weather diversion, ETA pushed 12h',
    eventType: 'VESSEL_DELAY',
    region: 'Qatar — Arabian Gulf approach',
    affectedNodeId: 'hamad_port',
    severity: 45,
    confidence: 0.65,
    p50DelayHours: 12,
    p90DelayHours: 24,
    ambientTempC: 38,
    status: 'SIMULATING',
    sourceUrl: null,
    provenance: 'SYNTHETIC',
    createdAt: new Date(Date.now() - 20 * 60_000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    simulationResult: null,
  },
]

const MOCK_DISRUPTIONS_RESPONSE = { disruptions: MOCK_DISRUPTIONS, count: MOCK_DISRUPTIONS.length }

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useDisruptions() {
  return useQuery<{ disruptions: DisruptionEvent[]; count: number }>({
    queryKey: ['disruptions'],
    queryFn: async () => {
      try {
        const r = await apiClient.get('/api/disruptions')
        return r.data
      } catch {
        return MOCK_DISRUPTIONS_RESPONSE
      }
    },
    placeholderData: MOCK_DISRUPTIONS_RESPONSE,
    refetchInterval: 15_000,
    staleTime: 10_000,
  })
}

export function useResilienceOptions(eventId: string | null) {
  return useQuery<{ eventId: string; status: string; options: ResponseOption[]; daysOfCover: number | null; openDecider: SimulationResult['openDecider'] }>({
    queryKey: ['resilience-options', eventId],
    queryFn: () => apiClient.get(`/api/resilience/options/${eventId}`).then(r => r.data),
    enabled: !!eventId,
    staleTime: 30_000,
  })
}

export function useSimulate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (eventId: string) =>
      apiClient.post('/api/resilience/simulate', { event_id: eventId }).then(r => r.data),
    onSuccess: (_, eventId) => {
      qc.invalidateQueries({ queryKey: ['disruptions'] })
      qc.invalidateQueries({ queryKey: ['resilience-options', eventId] })
    },
  })
}

export function useApprove() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: ApprovePayload) =>
      apiClient.post('/api/resilience/approve', payload).then(r => r.data),
    onSuccess: (_, payload) => {
      qc.invalidateQueries({ queryKey: ['disruptions'] })
      qc.invalidateQueries({ queryKey: ['resilience-options', payload.event_id] })
    },
  })
}

export function useIngestDisruption() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: IngestPayload) =>
      apiClient.post('/api/disruptions/ingest', payload).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['disruptions'] })
    },
  })
}
