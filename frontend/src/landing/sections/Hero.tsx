import { hero } from '../content/copy'
import BackgroundVideo from '../components/BackgroundVideo'
import QatarMap from '../components/QatarMap'

export default function Hero() {
  return (
    <section id="top" className="hisn-hero" aria-labelledby="hero-title">
      <div className="hero-background" aria-hidden="true" />
      <BackgroundVideo name="hero-video" className="hero-video" />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="hero-copy">
        <p className="hero-eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title" className="hero-title">
          <span>Food protected,</span>
          <span className="hero-title-accent">future perfected.</span>
        </h1>
        <p className="hero-body">{hero.body}</p>
      </div>

      <aside className="hero-aside" aria-label="Qatar municipality map">
        <h2 className="hero-aside-copy">
          Qatar at the center
          <span>of food resilience</span>
        </h2>
        <QatarMap />
        <a className="hero-map-dashboard" href="#journey">
          Explore route →
        </a>
      </aside>

      <div className="hero-bottom">
        <div className="hero-stat" aria-label="80 percent of Qatar's food is imported">
          <strong><span>80</span><span className="hero-stat-unit">%</span></strong>
          <p>of Qatar's food is imported.<br />Every cold-chain decision counts.</p>
        </div>
      </div>
    </section>
  )
}
