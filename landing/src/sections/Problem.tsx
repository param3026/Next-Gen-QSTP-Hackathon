import { useRef, useState, type KeyboardEvent } from 'react'
import Reveal from '@/components/Reveal'
import { problem } from '@/content/copy'

const chain = ['Harvest', 'Cold chain', 'Retail', 'Home']

export default function Problem() {
  const [activeIndex, setActiveIndex] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const active = problem.stats[activeIndex]

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let nextIndex = activeIndex
    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % problem.stats.length
    else if (event.key === 'ArrowLeft') nextIndex = (activeIndex + problem.stats.length - 1) % problem.stats.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = problem.stats.length - 1
    else return
    event.preventDefault()
    setActiveIndex(nextIndex)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section id="problem" className="problem-section" aria-labelledby="problem-title">
      <div className="problem-intro">
        <p className="section-eyebrow">{problem.eyebrow}</p>
        <h2 id="problem-title">{problem.title}</h2>
        <Reveal from="left">
          <p className="problem-body">{problem.body}</p>
        </Reveal>
      </div>

      <div className="impact-explorer">
        <div className="impact-tabs" role="tablist" aria-label="Explore the global food-loss picture">
          {problem.stats.map((stat, index) => (
            <button
              key={stat.id}
              ref={(element) => { tabRefs.current[index] = element }}
              id={`impact-tab-${stat.id}`}
              className={`impact-tab${activeIndex === index ? ' is-active' : ''}`}
              type="button"
              role="tab"
              aria-selected={activeIndex === index}
              aria-controls="impact-panel"
              tabIndex={activeIndex === index ? 0 : -1}
              onClick={() => setActiveIndex(index)}
              onKeyDown={onTabKeyDown}
            >
              <span className="impact-tab-index">0{index + 1}</span>
              <span>{stat.tab}</span>
              <span className="impact-tab-rule" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          id="impact-panel"
          className="impact-panel"
          role="tabpanel"
          aria-labelledby={`impact-tab-${active.id}`}
          aria-live="polite"
          aria-atomic="true"
          tabIndex={0}
        >
          <div className="impact-reading">
            <p className="impact-value" key={active.id}>
              {active.value}
            </p>
            <div className="impact-copy" key={`${active.id}-copy`}>
              <p>{active.label}</p>
              <p>{active.insight}</p>
            </div>
          </div>

          <div
            className={`impact-chain is-step-${active.focus}`}
            role="group"
            aria-label={`Relevant supply-chain stage: ${active.focus < 0 ? 'across the chain' : chain[active.focus]}`}
          >
            <div className="impact-chain-line" aria-hidden="true" />
            {chain.map((step, index) => (
              <span className={index === active.focus ? 'is-current' : ''} key={step}>
                <i aria-hidden="true" />
                {step}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="problem-sources">
        <p>
          {problem.target}{' '}
          <a href={problem.targetSource} target="_blank" rel="noreferrer">
            Reported strategy target
          </a>
        </p>
        <a href={problem.sourceUrl} target="_blank" rel="noreferrer">
          Global figures: {problem.source} · FAO / UNEP ↗
        </a>
      </div>
    </section>
  )
}
