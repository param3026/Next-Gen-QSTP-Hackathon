import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'

export function SensorSparkline({ timestamp, temperature, color }: {
  timestamp?: string; temperature?: number | null; color: string
}) {
  const [samples, setSamples] = useState<{ time: string; value: number }[]>([])
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!timestamp || temperature == null) return
    setSamples(old => old.at(-1)?.time === timestamp ? old :
      [...old.slice(-29), { time: timestamp, value: temperature }])
  }, [timestamp, temperature])

  if (!samples.length) return <span>—</span>
  const values = samples.map(s => s.value)
  const low = Math.min(...values) - 0.1
  const high = Math.max(...values) + 0.1
  const points = values.map((v, i) => [2 + 96 * i / Math.max(1, values.length - 1), 23 - 21 * (v - low) / (high - low)])
  const last = points[points.length - 1]
  return <svg viewBox="0 0 100 26" width="100%" height="26" role="img"
    aria-label={`Temperature trend, ${samples.length} samples, latest ${temperature} °C`}>
    <motion.path d={'M' + points.map(p => p.join(',')).join(' L')} fill="none"
      stroke={color} strokeWidth="2" initial={{ pathLength: reduced ? 1 : 0 }}
      animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 0.6 }} />
    <circle cx={last[0]} cy={last[1]} r="2" fill={color} />
  </svg>
}
