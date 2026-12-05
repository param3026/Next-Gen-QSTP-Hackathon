import { useQuery } from '@tanstack/react-query'
import { getTruck } from '../api/trucks'

export function useTruckDetail(id: string) {
  return useQuery({
    queryKey: ['truck', id],
    queryFn: () => getTruck(id),
    refetchInterval: 20_000,
    enabled: !!id,
  })
}
