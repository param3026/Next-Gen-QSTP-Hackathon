import { animate } from 'animejs'
import { useEffect, useRef } from 'react'
import { useReduceMotion } from '../../hooks/useDashboardMotion'

export function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const node = useRef<HTMLSpanElement>(null)
  const current = useRef({ value: 0 })
  const reduced = useReduceMotion()
  const format = (n: number) => n.toLocaleString('en', { maximumFractionDigits: decimals })
  useEffect(() => {
    const output = node.current
    if (!output) return
    const counter = current.current
    if (reduced) {
      counter.value = value
      output.textContent = format(value)
      return
    }
    const animation = animate(counter, {
      value, duration: 550, ease: 'outCubic',
      onUpdate: () => { output.textContent = format(counter.value) },
      onComplete: () => { output.textContent = format(value) },
    })
    return () => { animation.cancel() }
  }, [value, decimals, reduced])
  return <><span className="sr-only">{format(value)}</span><span aria-hidden="true" ref={node}>{format(value)}</span></>
}
