import { useQuery } from '@tanstack/react-query'
import { fetchFoodLossAnalytics, fetchFoodLossSeries } from '../fetchers'
import type { FoodLossAnalytics } from '../types'

// Offline mock — matches the FoodLossAnalytics shape from types.ts
const OFFLINE_FOOD_LOSS: FoodLossAnalytics = {
  period: 'offline',
  transportedKg: 5790,
  atRiskKg: 820,
  lostKg: 390,
  savedKg: 2400,
  lossRatePercent: 6.7,
  preventedLossPercent: 86,
  estimatedFinancialLoss: 48000,
  estimatedFinancialLossPrevented: 97200,
  co2AvoidedKg: 6000,
}

export function useFoodLossAnalytics() {
  return useQuery({
    queryKey: ['foodLossAnalytics'],
    queryFn: async () => {
      try {
        return await fetchFoodLossAnalytics()
      } catch {
        return OFFLINE_FOOD_LOSS
      }
    },
    placeholderData: OFFLINE_FOOD_LOSS,
  })
}

export function useFoodLossSeries() {
  return useQuery({
    queryKey: ['foodLossSeries'],
    queryFn: async () => {
      try {
        return await fetchFoodLossSeries()
      } catch {
        return { overTime: [], byProduct: [], byWarehouse: [], byCause: [] }
      }
    },
  })
}
