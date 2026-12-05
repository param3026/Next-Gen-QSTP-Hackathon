import { NavLink } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'
import { BrandMark } from './BrandMark'
import { GridIcon, BoltIcon, TruckIcon, BarChartIcon, SunIcon, MoonIcon } from '../icons'

const links = [
  { to: '/ops', label: 'Operations', Icon: GridIcon },
  { to: '/disruptions', label: 'Disruptions', Icon: BoltIcon },
  { to: '/fleet', label: 'Fleet', Icon: TruckIcon },
  { to: '/impact', label: 'Impact', Icon: BarChartIcon },
]

export function Sidebar() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
<<<<<<< Updated upstream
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
=======
    <aside className="app-sidebar">
      <NavLink to="/" title="HISN home" aria-label="HISN home" className="brand-link">
        <BrandMark size={42} />
        <span className="brand-copy">
          <strong>HISN <span lang="ar">حصن</span></strong>
          <small>Food resilience operations</small>
        </span>
>>>>>>> Stashed changes
      </NavLink>

      <p className="sidebar-section-label">Workspace</p>
      <nav className="sidebar-nav" aria-label="Dashboard">
        {links.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-footer">
        <button type="button" onClick={toggleTheme} className="sidebar-action" aria-label={`Switch to ${nextTheme} theme`}>
          {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          <span>Use {nextTheme} theme</span>
        </button>
        <NavLink to="/" className="sidebar-action">
          <span aria-hidden="true">←</span>
          <span>Back to website</span>
        </NavLink>
      </div>
    </aside>
  )
}
