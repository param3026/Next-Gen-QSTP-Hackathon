<<<<<<< Updated upstream
import { useEffect, useState } from 'react'
import BackgroundVideo, { hasVideo } from '../components/BackgroundVideo'
import DigitalOverlay from '../components/DigitalOverlay'
import ProvenanceTag from '../components/ProvenanceTag'
import SplitWords from '../components/SplitWords'
import TelemetryCard from '../components/TelemetryCard'
import { APP_URL, hero } from '../content/copy'
=======
import { hero } from '../content/copy'
import BackgroundVideo from '../components/BackgroundVideo'
import QatarMap from '../components/QatarMap'
>>>>>>> Stashed changes

export default function Hero() {
  return (
    <section id="top" className="hisn-hero" aria-labelledby="hero-title">
      <div className="hero-background" aria-hidden="true" />
      <BackgroundVideo name="hero" className="hero-video" />
      <div className="hero-overlay" aria-hidden="true" />

<<<<<<< Updated upstream
      <div className="mx-auto grid w-full max-w-[1400px] items-center gap-14 px-5 pt-32 pb-20 sm:px-8 sm:pb-28 lg:grid-cols-[1.15fr_0.85fr] xl:gap-20">
        <div>
          <p className="rise mb-5 font-mono text-xs font-medium tracking-[0.14em] text-primary uppercase" style={{ animationDelay: '0ms' }}>
            {hero.eyebrow}
          </p>
          <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-balance text-white sm:text-6xl xl:text-7xl">
            <SplitWords text={hero.title} show={shown} from="left" delay={150} step={70} />
          </h1>
          <p
            className="rise mt-6 max-w-2xl text-base leading-relaxed text-pretty text-text-primary sm:text-lg"
            style={{ animationDelay: '260ms' }}
          >
            {hero.body}
          </p>
          <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '400ms' }}>
            <a
              href="#demo"
              className="btn-shine rounded-sm bg-primary px-5 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
            >
              {hero.primaryCta}
            </a>
            <a
              href={APP_URL}
              className="rounded-sm border border-border bg-surface/85 px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-primary"
            >
              {hero.secondaryCta}
            </a>
          </div>
        </div>

        <div className="rise-right" style={{ animationDelay: '520ms' }}>
          <TelemetryCard />
        </div>
=======
      <div className="hero-copy">
        <h1 id="hero-title" className="hero-title">
          <span>When the cold</span>
          <span className="hero-title-accent">breaks,</span>
          <span>HISN responds.</span>
        </h1>
        <p className="sr-only">{hero.body}</p>
>>>>>>> Stashed changes
      </div>

      <aside className="hero-aside" aria-label="Qatar municipality map">
        <h2 className="hero-aside-copy">
          Qatar at the center
          <span>of food resilience</span>
        </h2>
        <QatarMap />
        <a className="hero-map-dashboard" href="#journey">
          Explore route
        </a>
      </aside>

      <div className="hero-bottom">
        <div className="hero-stat" aria-label="80 percent of Qatar's food is imported">
          <strong><span>80</span><span className="hero-stat-unit">%</span></strong>
          <p>of Qatar’s food is imported.<br />Every cold-chain decision counts.</p>
        </div>
      </div>
    </section>
  )
}
