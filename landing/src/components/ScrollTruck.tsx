import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '@/components/BackgroundVideo'

const route = [
  { id: 'top', progress: 0.4, x: 0.82, y: 0.72, scale: 0.82, angle: -2 },
  { id: 'journey', progress: 0.04, x: 0.78, y: 0.7, scale: 0.88, angle: 1 },
  { id: 'journey', progress: 0.29, x: 0.28, y: 0.72, scale: 1, angle: -2 },
  { id: 'journey', progress: 0.54, x: 0.76, y: 0.67, scale: 0.92, angle: 2 },
  { id: 'journey', progress: 0.79, x: 0.29, y: 0.73, scale: 0.86, angle: -1 },
  { id: 'journey', progress: 0.98, x: 0.75, y: 0.72, scale: 0.94, angle: 2 },
  { id: 'problem', progress: 0.45, x: 0.82, y: 0.74, scale: 0.82, angle: -2 },
  { id: 'how', progress: 0.45, x: 0.2, y: 0.76, scale: 0.9, angle: 1 },
  { id: 'demo', progress: 0.42, x: 0.82, y: 0.76, scale: 0.9, angle: -2 },
  { id: 'network', progress: 0.45, x: 0.2, y: 0.72, scale: 0.86, angle: 2 },
  { id: 'trust', progress: 0.45, x: 0.82, y: 0.75, scale: 0.86, angle: -1 },
  { id: 'architecture', progress: 0.45, x: 0.2, y: 0.75, scale: 0.9, angle: 2 },
  { id: 'closing', progress: 0.3, x: 0.8, y: 0.72, scale: 0.82, angle: -2 },
] as const

type RoutePoint = (typeof route)[number] & { at: number }

function easeInOut(value: number) {
  return value * value * (3 - 2 * value)
}

export default function ScrollTruck() {
  const truckRef = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const truck = truckRef.current
    const main = truck?.closest('main')
    if (!truck || !main) return

    if (reducedMotion) {
      truck.classList.add('scroll-truck--static')
      return
    }

    let points: RoutePoint[] = []
    let refreshNeeded = true
    let frame = 0
    let moveTimer = 0

    const refresh = () => {
      points = route.flatMap((stop) => {
        const section = document.getElementById(stop.id)
        if (!section) return []
        const rect = section.getBoundingClientRect()
        return [{
          ...stop,
          at: rect.top + window.scrollY + rect.height * stop.progress - window.innerHeight * 0.52,
        }]
      })
      refreshNeeded = false
    }

    const update = () => {
      frame = 0
      if (refreshNeeded) refresh()
      if (!points.length) return

      const scrollY = window.scrollY
      let left = points[0]
      let right = points[0]
      for (let index = 1; index < points.length; index += 1) {
        if (scrollY <= points[index].at) {
          right = points[index]
          left = points[index - 1]
          break
        }
        left = points[index]
        right = points[index]
      }

      const span = Math.max(1, right.at - left.at)
      const progress = easeInOut(Math.min(1, Math.max(0, (scrollY - left.at) / span)))
      const x = left.x + (right.x - left.x) * progress
      let y = left.y + (right.y - left.y) * progress
      const scale = left.scale + (right.scale - left.scale) * progress
      const angle = left.angle + (right.angle - left.angle) * progress
      let opacity = 0.94

      if (scrollY > points[points.length - 1].at) {
        const distance = scrollY - points[points.length - 1].at
        y += (distance / window.innerHeight) * 0.58
        opacity = Math.max(0, 0.94 - distance / (window.innerHeight * 0.7))
      }

      truck.style.transform =
        `translate3d(${x * window.innerWidth}px, ${y * window.innerHeight}px, 0) translate(-50%, -50%) scale(${scale}) rotate(${angle}deg)`
      truck.style.opacity = String(opacity)
      truck.style.setProperty('--wheel-angle', `${scrollY * 1.8}deg`)
      truck.dataset.moving = 'true'
      window.clearTimeout(moveTimer)
      moveTimer = window.setTimeout(() => {
        if (truckRef.current) truckRef.current.dataset.moving = 'false'
      }, 110)
    }

    const schedule = (refreshPoints = false) => {
      refreshNeeded ||= refreshPoints
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(() => schedule(true))
    observer.observe(main)

    window.addEventListener('scroll', () => schedule(), { passive: true })
    window.addEventListener('resize', () => schedule(true))
    schedule(true)

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', () => schedule())
      window.removeEventListener('resize', () => schedule(true))
      window.cancelAnimationFrame(frame)
      window.clearTimeout(moveTimer)
    }
  }, [reducedMotion])

  return (
    <div ref={truckRef} className="scroll-truck" aria-hidden="true">
      <svg viewBox="0 0 220 100" focusable="false">
        <defs>
          <linearGradient id="truck-cargo" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#21434b" />
            <stop offset="1" stopColor="#102a32" />
          </linearGradient>
          <linearGradient id="truck-cab" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#52f2d5" />
            <stop offset="1" stopColor="#20bba9" />
          </linearGradient>
        </defs>
        <ellipse cx="110" cy="85" rx="91" ry="8" fill="#02090c" opacity=".45" />
        <path d="M21 27a5 5 0 0 1 5-5h112v52H21z" fill="url(#truck-cargo)" stroke="#66eed9" strokeOpacity=".78" strokeWidth="1.5" />
        <path d="M28 31h96v39H28z" fill="none" stroke="#66eed9" strokeOpacity=".18" />
        <path d="M39 31v39m17-39v39m17-39v39m17-39v39m17-39v39" stroke="#8ef8e4" strokeOpacity=".18" strokeWidth="1" />
        <path d="M138 34h30q5 0 8 4l16 19v17h-57z" fill="url(#truck-cab)" stroke="#a0ffeb" strokeWidth="1.5" />
        <path d="M166 39h-19v15h32z" fill="#0c343a" stroke="#b6fff0" strokeOpacity=".75" strokeWidth="1" />
        <path d="M181 44 192 57h-13V44z" fill="#0c343a" stroke="#b6fff0" strokeOpacity=".75" strokeWidth="1" />
        <path d="M143 28h19v6h-19z" fill="#173c43" stroke="#66eed9" strokeOpacity=".8" />
        <path d="M195 65h4v8h-4z" fill="#eaff9b" />
        <path d="M24 72h171v4H24z" fill="#d4fff4" opacity=".82" />
        <path d="M26 76h166" stroke="#08171c" strokeOpacity=".8" strokeWidth="2" />
        <g className="scroll-truck-wheel" fill="#071318" stroke="#9af8e3" strokeWidth="2">
          <circle cx="60" cy="75" r="11" />
          <circle cx="60" cy="75" r="3" fill="#2fe4ca" stroke="none" />
          <path d="M60 66v6m0 6v6m-9-9h6m6 0h6m-15-6 4 4m4 4 4 4m0-12-4 4m-4 4-4 4" fill="none" stroke="#9af8e3" strokeWidth="1.2" />
          <circle cx="167" cy="75" r="11" />
          <circle cx="167" cy="75" r="3" fill="#2fe4ca" stroke="none" />
          <path d="M167 66v6m0 6v6m-9-9h6m6 0h6m-15-6 4 4m4 4 4 4m0-12-4 4m-4 4-4 4" fill="none" stroke="#9af8e3" strokeWidth="1.2" />
        </g>
        <path d="M69 47h38" stroke="#d7fff8" strokeOpacity=".85" strokeWidth="2" />
        <path d="M69 53h25" stroke="#7bbec9" strokeOpacity=".9" strokeWidth="1.5" />
        <path d="M69 60h31" stroke="#7bbec9" strokeOpacity=".6" strokeWidth="1.5" />
        <path d="M31 78h17" stroke="#2fe4ca" strokeWidth="2" />
      </svg>
    </div>
  )
}
