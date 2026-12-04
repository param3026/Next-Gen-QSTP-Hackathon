import { animate, stagger } from 'animejs'
import { useEffect, useRef, useSyncExternalStore } from 'react'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(listener: () => void) {
  preference.addEventListener('change', listener)
  return () => preference.removeEventListener('change', listener)
}
export function useReduceMotion() {
  return useSyncExternalStore(subscribe, () => preference.matches, () => true)
}

export function useCardStagger(groupKey = '') {
  const group = useRef<HTMLDivElement>(null)
  const reduced = useReduceMotion()
  useEffect(() => {
    const cards = group.current?.children
    if (reduced || !cards?.length) return
    const entrance = animate(Array.from(cards), {
      opacity: [0, 1], y: [7, 0], delay: stagger(40), duration: 260, ease: 'outQuad',
    })
    return () => { entrance.revert() }
  }, [reduced, groupKey])
  return group
}
