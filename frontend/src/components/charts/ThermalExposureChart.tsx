import { useReduceMotion } from '../../hooks/useDashboardMotion'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TelemetryPoint } from '../../types'

const clock = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
function fmt(ts: string) {
  return clock.format(new Date(ts))
}

// Interval is derived from consecutive timestamps so the chart agrees with the
// backend regardless of simulator tick rate (was hard-coded to 5 s, simulator
// sends every 3 s — this fixes that mismatch).
export function ThermalExposureChart({ data, safeMaxTempC = 4, fill }: { data: TelemetryPoint[]; safeMaxTempC?: number; fill?: boolean }) {
  const reduced = useReduceMotion()
  let cumulative = 0
  const chartData = data.map((p, i) => {
    const prevTs = i > 0 ? new Date(data[i - 1].timestamp).getTime() : new Date(p.timestamp).getTime()
    const dtSeconds = i > 0 ? (new Date(p.timestamp).getTime() - prevTs) / 1000 : 0
    // Arrhenius-style accumulation: (excess °C above safe max) × interval in hours
    cumulative += Math.max(0, p.temperatureC - safeMaxTempC) * (dtSeconds / 3600)
    return { time: fmt(p.timestamp), exposure: parseFloat(cumulative.toFixed(3)) }
  })

  return (
    <ResponsiveContainer width="100%" height={fill ? '100%' : 180}>
      <AreaChart data-thermal-exposure={cumulative.toFixed(5)} data={chartData} margin={{ top: 8, right: 24, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-risk-high)" stopOpacity={0.5} />
            <stop offset="95%" stopColor="var(--color-risk-high)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="2 4" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="time" tick={{ fill: 'var(--color-text-secondary)', fontSize: 9, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={{ stroke: 'var(--color-border)' }} interval="preserveStartEnd" minTickGap={75} />
        <YAxis domain={[0, (max: number) => Math.max(0.005, max * 1.12)]} tickFormatter={v => Number(v).toFixed(v < 1 ? 3 : 1)} tick={{ fill: 'var(--color-text-secondary)', fontSize: 9, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={36} />
        <Tooltip contentStyle={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', borderRadius: 4, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }} formatter={(v) => [Number(v).toFixed(3), '°C·h exposure']} labelStyle={{ color: 'var(--color-text-secondary)' }} />
        <ReferenceLine y={35} stroke="var(--color-risk-critical)" strokeDasharray="4 3" strokeWidth={1.5} label={{ value: 'THRESHOLD', fill: 'var(--color-risk-critical)', fontSize: 8, position: 'right' }} />
        <Area type="monotone" dataKey="exposure" stroke="var(--color-risk-high)" strokeWidth={2.5} fill="url(#expGrad)" dot={false} isAnimationActive={!reduced} animationDuration={650} animationEasing="ease-out" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
