import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFoodLossSeries } from '../../api/hooks/useAnalytics'
import { useReduceMotion } from '../../hooks/useDashboardMotion'

const day = (ms: number) => new Date(ms).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export function FoodLossChart() {
  const { data, isLoading } = useFoodLossSeries()
  const reduced = useReduceMotion()
  const points = data?.overTime ?? []
  return (
    <figure style={{ margin: 0, padding: '10px 14px', border: '1px solid var(--color-border)', borderRadius: 6, background: 'var(--color-surface)', flexShrink: 0, animation: 'slide-in-up 0.35s ease-out both' }}>
      <figcaption style={{ fontSize: 12, marginBottom: 6 }}>Food loss · kg per day <span style={{color:'var(--color-text-secondary)'}}> · estimated and projected</span></figcaption>
      {points.length ? <ResponsiveContainer width="100%" height={116}>
        <AreaChart data={points} margin={{ left: 0, right: 14, top: 5, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis dataKey="dateMs" tickFormatter={day} fontSize={10} />
          <YAxis width={38} fontSize={10} />
          <Tooltip labelFormatter={v => day(Number(v))} contentStyle={{ background: 'var(--color-surface)' }} />
          <Area dataKey="predictedLostKg" name="Predicted loss" unit=" kg" stroke="var(--color-risk-medium)" fill="var(--color-risk-medium)" fillOpacity={0.12} dot={points.length === 1} isAnimationActive={!reduced} animationDuration={650} />
          <Area dataKey="lostKg" name="Estimated loss" unit=" kg" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.18} dot={points.length === 1} isAnimationActive={!reduced} animationDuration={650} />
        </AreaChart>
      </ResponsiveContainer> : <p style={{ fontSize: 12 }}>{isLoading ? 'Loading loss history…' : 'No daily loss estimates available yet.'}</p>}
    </figure>
  )
}
