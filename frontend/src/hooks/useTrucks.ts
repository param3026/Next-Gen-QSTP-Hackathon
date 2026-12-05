import { useQuery } from '@tanstack/react-query'
import { getTrucks } from '../api/trucks'

export function useTrucks() {
  return useQuery({
    queryKey: ['trucks'],
    queryFn: getTrucks,
    refetchInterval: 10_000,
  })
}
