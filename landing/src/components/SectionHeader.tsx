import type { ReactNode } from 'react'
import Reveal, { type RevealFrom } from './Reveal'

export default function SectionHeader({
  eyebrow,
  title,
  body,
  aside,
  from = 'below',
}: {
  eyebrow: string
  title: string
  body?: string
  aside?: ReactNode
  from?: RevealFrom
}) {
  return (
    <div className="max-w-3xl">
      <p className="section-eyebrow">{eyebrow}</p>
      <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em] text-balance text-white sm:text-4xl">
        {title}
      </h2>
      {body && (
        <Reveal from={from}>
          <p className="mt-4 text-base leading-relaxed text-pretty text-text-secondary sm:text-lg">{body}</p>
        </Reveal>
      )}
      {aside && (
        <Reveal from={from} className="mt-4">
          {aside}
        </Reveal>
      )}
    </div>
  )
}
