import { animate, stagger } from 'animejs'
import { useEffect, useRef } from 'react'
import { useReduceMotion } from '../../hooks/useDashboardMotion'

const nodes = [
  { id: 'V001', x: 25, y: 13 }, { id: 'V002', x: 25, y: 45 },
  { id: 'Hamad Port', x: 128, y: 29 }, { id: 'WH01', x: 235, y: 29 },
  { id: 'T102', x: 328, y: 29 }, { id: 'ST01', x: 423, y: 29 },
]
const legs = ['M48 13 Q70 13 83 29', 'M48 45 Q70 45 83 29', 'M83 29 H94', 'M163 29 H210', 'M260 29 H304', 'M352 29 H400']

export function ShipToShelf() {
  const diagram = useRef<SVGSVGElement>(null)
  const reduced = useReduceMotion()
  useEffect(() => {
    if (reduced || !diagram.current) return
    const draw = animate(diagram.current.querySelectorAll('path'), {
      strokeDashoffset: [1, 0], delay: stagger(110), duration: 480, ease: 'outQuad',
    })
    return () => { draw.revert() }
  }, [reduced])
  return (
    <figure style={{ margin: 0, padding: '6px 14px', borderTop: '1px solid var(--color-border)' }}>
      <figcaption style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Ship to shelf</figcaption>
      <svg ref={diagram} viewBox="0 0 450 57" width="100%" height="54" role="group" aria-label="V001 and V002 to Hamad Port, WH01, T102 and ST01">
        {legs.map(d => <path key={d} d={d} fill="none" stroke="var(--color-primary)" strokeWidth="2" pathLength="1" strokeDasharray="1" />)}
        {nodes.map(({ id, x, y }) => {
          const vehicle = /^[VT]\d+$/.test(id)
          const label = <text x={x} y={y + 4} textAnchor="middle" fill={vehicle ? 'var(--color-primary)' : 'var(--color-text-primary)'} fontSize="11" fontFamily="var(--font-mono)">{id}</text>
          return vehicle ? <a key={id} href={`/trucks/${id}`} aria-label={`View cargo and sensors for ${id}`}><rect x={x-23} y={y-10} width="46" height="20" rx="4" fill="var(--color-elevated)" />{label}</a> : <g key={id}>{label}</g>
        })}
      </svg>
    </figure>
  )
}
