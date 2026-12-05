import { useEffect, useState } from 'react'
import { APP_URL, brand, nav } from '@/content/copy'
import Logo from '@/components/Logo'

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`landing-nav${scrolled ? ' is-scrolled' : ''}`}>
      <nav className="landing-nav-inner" aria-label="Main navigation">
        <a href="#top" aria-label={`${brand.name} ${brand.nameAr} — back to top`} className="hero-brand">
          <Logo size={42} wordmarkSize="1.18rem" />
        </a>
        <ul className="landing-nav-links">
          {nav.map((item) => (
            <li key={item.href}>
              <a href={item.href} className="transition-colors hover:text-white">
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <a href={APP_URL} className="landing-nav-dashboard">Dashboard</a>
      </nav>
    </header>
  )
}
