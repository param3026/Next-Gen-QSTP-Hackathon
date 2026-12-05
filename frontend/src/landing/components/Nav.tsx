import { useEffect, useState } from 'react'
import { APP_URL, nav } from '../content/copy'
import Logo from '../components/Logo'

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24)
      if (window.scrollY > 24) setOpen(false)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const close = () => setOpen(false)

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? 'border-b border-border/60 bg-base/95 backdrop-blur-sm' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#top" aria-label="HISN — back to top" className="text-white">
          <Logo size={42} wordmarkSize="1.18rem" />
        </a>

        {/* Desktop links */}
        <ul className="hidden items-center gap-7 text-sm text-text-secondary md:flex">
          {nav.map((item) => (
            <li key={item.href}>
              <a href={item.href} className="transition-colors hover:text-white">
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href={APP_URL}
            className="btn-shine shrink-0 rounded-sm bg-primary px-3.5 py-2 text-xs font-semibold tracking-[0.04em] text-on-accent transition-colors hover:bg-primary-dim"
          >
            Open dashboard
          </a>

          {/* Hamburger — mobile only */}
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded-sm md:hidden"
          >
            <span
              className={`block h-0.5 w-5 bg-white/80 transition-transform duration-200 ${open ? 'translate-y-[6.5px] rotate-45' : ''}`}
            />
            <span
              className={`block h-0.5 w-5 bg-white/80 transition-opacity duration-200 ${open ? 'opacity-0' : ''}`}
            />
            <span
              className={`block h-0.5 w-5 bg-white/80 transition-transform duration-200 ${open ? '-translate-y-[6.5px] -rotate-45' : ''}`}
            />
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-border/60 bg-base/97 backdrop-blur-sm md:hidden">
          <ul className="mx-auto flex max-w-[1400px] flex-col px-5 py-2 sm:px-8">
            {nav.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={close}
                  className="flex h-11 items-center text-sm text-text-secondary transition-colors hover:text-white"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li className="mt-1 border-t border-border/40 py-3">
              <a
                href={APP_URL}
                onClick={close}
                className="btn-shine inline-block rounded-sm bg-primary px-4 py-2.5 text-xs font-semibold tracking-[0.04em] text-on-accent"
              >
                Open dashboard
              </a>
            </li>
          </ul>
        </div>
      )}
    </header>
  )
}
