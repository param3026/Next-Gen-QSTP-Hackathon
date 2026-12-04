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

// ── Hooks ─────────────────────────────────────────────────────────────────────

export function useDisruptions() {
  return useQuery<{ disruptions: DisruptionEvent[]; count: number }>({
    queryKey: ['disruptions'],
    queryFn: () => apiClient.get('/api/disruptions').then(r => r.data),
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
