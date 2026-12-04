// The full HISN marketing landing page, embedded in the main React app.
// Wrapped in data-theme="dark" so the dark-mode CSS vars apply —
// the landing page IS the logo: dark hex face background, neon mint primary.
import './landing.css'
import { LiveProvider } from './live/LiveProvider'
import Nav from './components/Nav'
import Hero from './sections/Hero'
import LiveStats from './sections/LiveStats'
import Problem from './sections/Problem'
import Journey from './sections/Journey'
import Pipeline from './sections/Pipeline'
import Scenario from './sections/Scenario'
import Network from './sections/Network'
import Provenance from './sections/Provenance'
import Architecture from './sections/Architecture'
import CallToAction from './sections/CallToAction'
import Footer from './sections/Footer'

export default function LandingPage() {
  return (
    <div data-theme="dark" style={{ colorScheme: 'dark', minHeight: '100%' }}>
      <LiveProvider>
        <Nav />
        <main>
          <Hero />
          <LiveStats />
          <Problem />
          <Journey />
          <Pipeline />
          <Scenario />
          <Network />
          <Provenance />
          <Architecture />
          <CallToAction />
        </main>
        <Footer />
      </LiveProvider>
    </div>
  )
}
