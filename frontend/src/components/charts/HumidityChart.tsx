import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReduceMotion } from '../../hooks/useDashboardMotion'
import type { TelemetryPoint } from '../../types'

const clock = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
function fmt(ts: string) {
  return clock.format(new Date(ts))
}

export function HumidityChart({ data, fill }: { data: TelemetryPoint[]; fill?: boolean }) {
  const reduced = useReduceMotion()
  const chartData = data.map((p) => ({ time: fmt(p.timestamp), humidity: p.humidityPct }))
  return (
    <ResponsiveContainer width="100%" height={fill ? '100%' : 180}>
      <LineChart data={chartData} margin={{ top: 8, right: 24, left: 4, bottom: 0 }}>
        <CartesianGrid strokeDasharray="2 4" stroke="var(--color-border)" vertical={false} />
        <XAxis dataKey="time" tick={{ fill: 'var(--color-text-secondary)', fontSize: 9, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={{ stroke: 'var(--color-border)' }} interval="preserveStartEnd" minTickGap={75} />
        <YAxis tick={{ fill: 'var(--color-text-secondary)', fontSize: 9, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} unit="%" domain={[40, 100]} width={32} />
        <Tooltip contentStyle={{ background: 'var(--color-elevated)', border: '1px solid var(--color-border)', borderRadius: 4, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--color-text-primary)' }} formatter={(v) => [`${Number(v)}%`, 'Humidity']} labelStyle={{ color: 'var(--color-text-secondary)' }} />
        <Line type="monotone" dataKey="humidity" stroke="var(--color-text-secondary)" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: 'var(--color-text-secondary)', stroke: 'var(--color-base)', strokeWidth: 2 }} isAnimationActive={!reduced} animationDuration={650} animationEasing="ease-out" />
      </LineChart>
    </ResponsiveContainer>
  )
}
