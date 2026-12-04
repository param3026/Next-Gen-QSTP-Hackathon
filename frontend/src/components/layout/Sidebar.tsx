import { NavLink } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { BrandMark } from './BrandMark'
import { GridIcon, BoltIcon, TruckIcon, BarChartIcon, SunIcon, MoonIcon } from '../icons'

// All colors come from CSS variables — the sidebar automatically
// uses the light palette in light mode and the dark palette in dark mode.
// Light mode: white sidebar with teal accent.
// Dark mode:  logo-face (#09141A) with neon mint accent.

const links = [
  { to: '/ops',         label: 'OPS',    Icon: GridIcon,     title: 'Command Center' },
  { to: '/disruptions', label: 'SHOCK',  Icon: BoltIcon,     title: 'Supply Shock Response' },
  { to: '/fleet',       label: 'FLEET',  Icon: TruckIcon,    title: 'Fleet & Vessels' },
  { to: '/impact',      label: 'IMPACT', Icon: BarChartIcon, title: 'Impact & History' },
]

export function Sidebar() {
  const { theme, toggleTheme } = useTheme()

  return (
    <aside style={{
      width: 64,
      background: 'var(--color-sidebar)',
      borderRight: '1px solid var(--color-sidebar-border)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: 12,
      paddingBottom: 12,
      flexShrink: 0,
      overflowY: 'auto',
      transition: 'background 0.2s, border-color 0.2s',
    }}>

      {/* Brand mark — clicking always returns to the home page */}
      <NavLink
        to="/"
        title="HISN | حصن — Gulf Food Resilience Platform"
        aria-label="HISN home"
        style={{ marginBottom: 18, display: 'block', outline: 'none' }}
      >
        <BrandMark size={29} />
      </NavLink>

      {/* Nav items */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%', padding: '0 6px' }}>
        {links.map(({ to, label, Icon, title }) => (
          <NavLink
            key={to}
            to={to}
            title={title}
            style={({ isActive }) => ({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              padding: '9px 4px',
              borderRadius: 7,
              textDecoration: 'none',
              transition: 'background 0.12s',
              background: isActive ? 'var(--color-sidebar-active-bg)' : 'transparent',
              color: isActive ? 'var(--color-sidebar-active-text)' : 'var(--color-sidebar-text)',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={17}
                  style={{
                    color: isActive ? 'var(--color-sidebar-active-text)' : 'var(--color-sidebar-text)',
                    opacity: isActive ? 1 : 0.65,
                    transition: 'color 0.12s, opacity 0.12s',
                  }}
                />
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 8.5,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: isActive ? 'var(--color-sidebar-active-text)' : 'var(--color-sidebar-text)',
                  opacity: isActive ? 1 : 0.65,
                  transition: 'color 0.12s, opacity 0.12s',
                }}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        style={{
          width: 44,
          height: 36,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          borderRadius: 7,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          color: 'var(--color-sidebar-text)',
          opacity: 0.6,
          transition: 'opacity 0.12s, background 0.12s',
        }}
        onMouseEnter={e => {
          const b = e.currentTarget as HTMLButtonElement
          b.style.opacity = '1'
          b.style.background = 'var(--color-sidebar-active-bg)'
        }}
        onMouseLeave={e => {
          const b = e.currentTarget as HTMLButtonElement
          b.style.opacity = '0.6'
          b.style.background = 'transparent'
        }}
      >
        {theme === 'dark'
          ? <SunIcon  size={15} style={{ color: 'var(--color-sidebar-text)' }} />
          : <MoonIcon size={15} style={{ color: 'var(--color-sidebar-text)' }} />
        }
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: 8,
          fontWeight: 600,
          letterSpacing: '0.07em',
          color: 'var(--color-sidebar-text)',
        }}>
          {theme === 'dark' ? 'LIGHT' : 'DARK'}
        </span>
      </button>
    </aside>
  )
}
