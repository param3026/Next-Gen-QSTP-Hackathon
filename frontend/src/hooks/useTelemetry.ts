import { useQuery } from '@tanstack/react-query'
import { getTelemetry } from '../api/trucks'

export function useTelemetry(id: string) {
  return useQuery({
    queryKey: ['telemetry', id],
    queryFn: () => {
      const to   = new Date().toISOString()
      const from = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
      return getTelemetry(id, from, to)
    },
    refetchInterval: 3_000,
    enabled: !!id,
  })
}
