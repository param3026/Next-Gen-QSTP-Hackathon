import { useQuery } from '@tanstack/react-query'
import { getTrucks } from '../api/trucks'
import { MOCK_TRUCKS } from '../mocks/data'

// Try the real API first; fall back to mock data when the backend is offline.
// When the backend comes up the query auto-refetches and replaces the mocks.
export function useTrucks() {
  return useQuery({
    queryKey: ['trucks'],
    queryFn: async () => {
      try {
        return await getTrucks()
      } catch {
        return MOCK_TRUCKS
      }
    },
    placeholderData: MOCK_TRUCKS,
    refetchInterval: 10_000,
  })
}
